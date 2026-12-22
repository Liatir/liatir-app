import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createGunzip, gunzipSync } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

export class Guard extends Error {}
function check(ok, reason) {
  if (!ok) throw new Guard(reason);
}

async function identify(path, real, size, digest) {
  const { size: bytes } = await stat(path);
  check(real ? bytes === size : bytes < 4096, 'Input length mismatch');
  const md5 = createHash('md5');
  const sha = createHash('sha256');
  for await (const chunk of createReadStream(path)) {
    md5.update(chunk);
    sha.update(chunk);
  }
  check(!real || md5.digest('hex') === digest, 'Input checksum mismatch');
  return { bytes, sha256: sha.digest('hex') };
}

// Validate the TBI structure, reference names and optional per-reference record counters.
// The row scan deliberately ignores compressed offsets and never seeks to an allele.
async function tabix(path) {
  const raw = gunzipSync(await readFile(path), { maxOutputLength: 32 * 1024 * 1024 });
  check(raw.readUInt32LE(0) === 0x01494254 && raw.readInt32LE(8) === 2, 'Expected a VCF index');
  const count = raw.readInt32LE(4);
  let p = 36 + raw.readInt32LE(32);
  const names = raw.toString('utf8', 36, p).split('\0').filter(Boolean);
  check(count > 0 && names.length === count && new Set(names).size === count, 'Index reference mismatch');
  const totals = new Map();
  function next() {
    const n = raw.readUInt32LE(p);
    p += 4;
    return n;
  }
  for (const name of names) {
    const bins = next();
    for (let b = 0; b < bins; b++) {
      const id = next(), chunks = next();
      if (id === 37450 && chunks === 2) {
        totals.set(name, Number(raw.readBigUInt64LE(p+16) + raw.readBigUInt64LE(p+24)));
      }
      p += 16 * chunks;
    }
    const linear = next();
    p += 8 * linear;
  }
  check(p === raw.length || p + 8 === raw.length, 'Unexpected index layout');
  return { names, totals };
}

function add(map, key) {
  map.set(key, (map.get(key) || 0) + 1);
}

function overview(rows) {
  const groups = new Map();
  const bySite = new Map();
  for (const row of rows) {
    if (!bySite.has(row.site)) bySite.set(row.site, new Set());
    bySite.get(row.site).add(row.group);
    if (!row.group) continue;
    if (!groups.has(row.group)) groups.set(row.group, new Set());
    groups.get(row.group).add(row.site);
  }
  const distribution = new Map();
  const sizes = [...groups.values()].map(s => s.size).sort((a,b) => b-a);
  for (const n of sizes) add(distribution, n);
  return {
    records: rows.length, positions: bySite.size, repeatedPositions: rows.length - bySite.size,
    conflictingPositions: [...bySite.values()].filter(s => s.size > 1).length,
    parentLabels: groups.size, siteParentPairs: sizes.reduce((n,x) => n+x, 0),
    largestParent: sizes[0] || 0, topFivePairs: sizes.slice(0,5).reduce((n,x) => n+x, 0),
    parentsByNumberOfSites: Object.fromEntries(distribution)
  };
}

function summarize(rows) {
  const count = test => rows.filter(test).length;
  return {
    ...overview(rows), oneHit: count(r => r.hits === 1), multiHit: count(r => r.hits > 1),
    hitsUnavailable: count(r => r.hits === 0), missingParent: count(r => r.missing),
    ambiguousParent: count(r => !r.missing && !r.group),
    pass: count(r => r.filter === 'PASS'), unfiltered: count(r => r.filter === '.'),
    otherFilter: count(r => !['PASS','.'].includes(r.filter)),
    multiAllelic: count(r => r.multi), literalAvailable: count(r => r.literal),
    typeConflict: count(r => r.conflict), missingType: count(r => r.noType),
    multiHitNamed: overview(rows.filter(r => r.hits > 1 && r.group)),
    multiHitLiteral: overview(rows.filter(r => r.hits > 1 && r.group && r.literal && !r.conflict && !r.multi)),
    multiHitPass: overview(rows.filter(r => r.hits > 1 && r.group && r.literal && !r.conflict && !r.multi && r.filter === 'PASS'))
  };
}

const keys = ['ITYPE_N', 'DTYPE_N', 'SRC_GENE', 'NB_EXONS', 'SVTYPE'];
// Keep stream errors on a single promise so that the Plugin can sanitize every failure.
async function* lines(stream) {
  stream.setEncoding('utf8');
  let pending = '';
  for await (const chunk of stream) {
    const parts = (pending + chunk).split('\n');
    pending = parts.pop();
    for (const line of parts) yield line.replace(/\r$/, '');
  }
  if (pending) yield pending;
}

function rowFields(line) {
  // Extract exactly the first eight columns. Never tokenize FORMAT or individual calls.
  const cells = [];
  let start = 0;
  for (let i=0; i<8; i++) {
    const end = line.indexOf('\t', start);
    check(end !== -1 || i === 7, 'Malformed data row');
    cells.push(line.slice(start, end === -1 ? undefined : end));
    start = end + 1;
  }
  return cells;
}

export async function inventory({ annotations, index, mode }) {
  const real = mode === 'vienna';
  check(real || mode === 'fixture', 'Unknown mode');
  const files = {
    table: await identify(annotations, real, 42548475, '82d9ef66d9c03111a76761efbb05583b'),
    index: await identify(index, real, 730899, 'c8b2ac0986340e0c93ed2d76af179fac')
  };
  const tbi = await tabix(index);
  const counts = new Map(), declarations = new Set(), observed = new Set();
  const primary = [], reference = [];
  let header = false, chm = false, otherBuild = false, test = false, firstLength = 0;
  let records = 0, dual = 0, complexPsd = 0, columns = 0;
  await pipeline(createReadStream(annotations), createGunzip(), async stream => {
    for await (const line of lines(stream)) {
      if (line.startsWith('##')) {
        check(!header, 'Unexpected header');
        if (/^##(reference|assembly)=/i.test(line)) {
          chm ||= /chm13|hs1\b/i.test(line);
          otherBuild ||= /GRCh38|hg38/i.test(line);
          test ||= line === '##reference=artificial-304';
        }
        const contig = /^##contig=<ID=(?:chr)?1,.*?length=(\d+)/i.exec(line);
        if (contig) firstLength = Number(contig[1]);
        const key = /^##INFO=<ID=([^,>]+)/.exec(line)?.[1];
        if (keys.includes(key)) declarations.add(key);
        continue;
      }
      if (line.startsWith('#CHROM\t')) {
        check(!header && line.startsWith('#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO'), 'Bad column names');
        columns = line.split('\t').length;
        check(real ? !test : test, 'Wrong dataset');
        header = true;
        continue;
      }
      check(header, 'Missing header');
      const [chrom, pos, , ref, alt, , filter, info] = rowFields(line);
      check(/^[1-9]\d*$/.test(pos), 'Malformed position');
      add(counts, chrom);
      records++;
      const tags = new Map();
      for (const item of info.split(';')) {
        const eq = item.indexOf('=');
        const k = item.slice(0, eq);
        if (eq < 1 || !keys.includes(k)) continue;
        check(!tags.has(k), 'Duplicate annotation key');
        observed.add(k);
        tags.set(k, item.slice(eq+1));
      }
      const ins = tags.get('ITYPE_N') === 'PSD', del = tags.get('DTYPE_N') === 'PSD';
      if (!ins && !del) {
        if (['ITYPE_N','DTYPE_N'].some(k => tags.get(k)?.includes('PSD'))) complexPsd++;
        continue;
      }
      if (ins && del) { dual++; continue; }
      const parent = tags.get('SRC_GENE') || '';
      const missing = /^(?:\.|NA|None|unknown)?$/i.test(parent);
      const group = !missing && /^[\w.-]+$/.test(parent) ? parent : null;
      const n = tags.get('NB_EXONS');
      const type = tags.get('SVTYPE');
      const allele = ins ? alt : ref;
      const literal = allele.length > 1 && /^[a-z]+$/i.test(allele);
      (ins ? primary : reference).push({
        site: (ins ? 'I' : 'D') + chrom + ':' + pos, group, missing, literal, filter,
        multi: alt.includes(','), hits: /^[1-9]\d*$/.test(n) ? Number(n) : 0,
        conflict: !!type && type !== (ins ? 'INS' : 'DEL'), noType: !type
      });
    }
  });
  check(header && records > 0, 'Empty annotation table');
  check(tbi.names.length === counts.size && tbi.names.every((name,i) => name === [...counts.keys()][i]),
    'Index contigs disagree');
  check([...tbi.totals].every(([k,n]) => counts.get(k) === n), 'Index counts disagree');
  return {
    mode, files, records, columns, indexedContigs: counts.size, checkedIndexCounts: tbi.totals.size,
    chm13ReferenceTag: chm, grch38ReferenceTag: otherBuild,
    chm13Chr1Length: firstLength === 248387328, chr1LengthDeclared: firstLength > 0,
    declared: keys.filter(k => declarations.has(k)), observed: keys.filter(k => observed.has(k)),
    dual, complexPsd, insertions: summarize(primary), deletions: summarize(reference),
    combined: summarize([...primary, ...reference])
  };
}
