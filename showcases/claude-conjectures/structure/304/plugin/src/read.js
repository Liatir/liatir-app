import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createGunzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { pins } from './pins.js';

export class Guard extends Error {}
export function check(value, message) {
  if (!value) throw new Guard(message);
}

export async function verify(input) {
  check(['vienna','fixture'].includes(input.mode), 'Unknown mode');
  const files = {};
  for (const [k,pin] of Object.entries(pins)) {
    const path = input[k], bytes = (await stat(path)).size;
    const sha = createHash('sha256');
    for await (const chunk of createReadStream(path)) sha.update(chunk);
    const sha256 = sha.digest('hex');
    check(input.mode === 'vienna' ? sha256 === pin : bytes < 16384, 'Input identity mismatch');
    files[k] = { bytes, sha256 };
  }
  return files;
}

// A single stream owner catches decompression errors before they reach Jobs.
export async function scan(path, visit, compressed = true) {
  const sources = [createReadStream(path)];
  if (compressed) sources.push(createGunzip());
  await pipeline(...sources, async stream => {
    stream.setEncoding('utf8');
    let pending = '';
    for await (const block of stream) {
      const lines = (pending + block).split('\n');
      pending = lines.pop();
      for (const line of lines) if (line) visit(line.trimEnd());
    }
    if (pending) visit(pending.trimEnd());
  });
}

export function add(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

export async function table(input) {
  const sizes = new Map(), contigs = new Map(), seen = new Set(), bySite = new Map(), rows = [];
  await scan(input.sizes, line => {
    const [chrom,len] = line.split(/\s+/);
    sizes.set(chrom, +len);
  }, false);
  let columns = false, fixture = false, total = 0;
  await scan(input.annotations, line => {
    if (line[0] === '#') {
      fixture ||= line === '##reference=artificial-304';
      const c = /^##contig=<ID=([^,]+),.*?length=(\d+)/i.exec(line);
      if (c) contigs.set(c[1], +c[2]);
      if (line.startsWith('#CHROM')) columns = line === '#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO';
      return;
    }
    total++;
    const cells = line.split('\t');
    check(columns && cells.length === 8, 'Table schema mismatch');
    const [chrom,pos,,ref,alt,,filter,info] = cells;
    seen.add(chrom);
    if (!info.includes('TYPE_N=PSD')) return;
    const tags = Object.fromEntries(info.split(';').map(x => x.split('=')));
    const ins = tags.ITYPE_N === 'PSD';
    if (!ins && tags.DTYPE_N !== 'PSD') return;
    const label = tags.SRC_GENE, hits = +tags.NB_EXONS;
    const site = (ins ? 'I' : 'D') + chrom + ':' + pos;
    check(label && hits > 0 && pos > 0 && filter === 'PASS', 'Unexpected call');
    const [a,b] = ins ? [ref,alt] : [alt,ref];
    const valid = /^[ACGT]$/i.test(a) && /^[ACGTN]+$/i.test(b) && b.length > 1 && a.toUpperCase() === b[0].toUpperCase();
    const row = { chrom, site, label, hits, ins, start: +pos, end: +pos + ref.length - 1,
      sequence: valid ? b.slice(1).toUpperCase() : '' };
    add(bySite, site, row);
    rows.push(row);
  });
  const consistent = [...seen].filter(k => sizes.has(k) && sizes.get(k) === contigs.get(k)).length;
  check(fixture === (input.mode === 'fixture') && rows.length, 'Panel mismatch');
  check(consistent === seen.size, 'Chromosome size mismatch');
  if (!fixture) check(total === 161332 && seen.size === 23 && rows.length === 292 &&
    rows.filter(r => r.ins).length === 203 && rows.filter(r => r.hits > 1 && r.ins).length === 76 &&
    rows.every(r => r.ins || r.hits === 1), 'Inventory mismatch');
  for (const row of rows) row.repeated = bySite.get(row.site).length > 1;
  return { rows, total, consistent };
}

export async function families(input, rows) {
  const groups = new Map(), names = new Set(rows.map(r => r.label));
  let header;
  await scan(input.groups, line => {
    const fields = line.split('\t');
    if (!header) {
      header = ['symbol','gene_group_id'].map(s => fields.indexOf(s));
      check(!header.includes(-1), 'Group schema mismatch');
      return;
    }
    const label = fields[header[0]];
    if (!names.has(label)) return;
    groups.set(label, (fields[header[1]] || '').replaceAll('"','').split('|').filter(Boolean));
  }, false);
  for (const row of rows) row.groups = groups.get(row.label) || [];
}
