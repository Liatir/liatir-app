import { createReadStream, promises as fs } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { RULES } from './rules.js';
import { WordIndex } from './words.js';
import { Guard } from '../../plugin/src/tools.js';

/** Reads a gzipped FASTQ record by record without copying each line. */
class Fastq {
  constructor(path) {
    this.chunks = createReadStream(path, { highWaterMark: 4 << 20 }).pipe(createGunzip({ chunkSize: 1 << 20 }))[Symbol.asyncIterator]();
    this.buffer = Buffer.alloc(0);
    this.at = 0;
  }

  /** Move to the next record already in memory; false when more data is needed. */
  next() {
    const { buffer } = this;
    const a = buffer.indexOf(10, this.at);
    const b = a < 0 ? -1 : buffer.indexOf(10, a + 1);
    const c = b < 0 ? -1 : buffer.indexOf(10, b + 1);
    if (c < 0) return false;
    const d = c + 1 + (b - a - 1);           // qualities are as long as the sequence
    if (d >= buffer.length) return false;
    if (buffer[this.at] !== 64 || buffer[b + 1] !== 43 || buffer[d] !== 10) throw new Guard('Damaged FASTQ record');
    this.name = this.at + 1;
    this.from = a + 1;
    this.to = b;
    this.at = d + 1;
    return true;
  }

  async fill() {
    const { value, done } = await this.chunks.next();
    if (done) {
      if (this.at < this.buffer.length) throw new Guard('FASTQ ends inside a record');
      return false;
    }
    this.buffer = this.at < this.buffer.length ? Buffer.concat([this.buffer.subarray(this.at), value]) : value;
    this.at = 0;
    return true;
  }

  id() {
    let end = this.name;
    while (this.buffer[end] !== 32 && this.buffer[end] !== 10 && this.buffer[end] !== 47) end++;
    return this.buffer.latin1Slice(this.name, end);
  }

  text(from, to) { return this.buffer.latin1Slice(from, Math.min(to, this.to)); }
}

/** Walk a paired library to its end, handing each pair of reads to `use`. Both files must hold the published number of pairs. */
export async function eachPair(r1, r2, expectedPairs, use) {
  const [a, b] = [new Fastq(r1), new Fastq(r2)];
  let pairs = 0;
  let letters = 0;
  for (;;) {
    let more = true;
    while (more && !a.next()) more = await a.fill();
    if (!more) {
      do if (b.next()) throw new Guard('R2 has more reads than R1'); while (await b.fill());
      break;
    }
    while (!b.next()) if (!(await b.fill())) throw new Guard('R2 has fewer reads than R1');
    if (pairs % 100000 === 0 && a.id() !== b.id()) throw new Guard(`Reads out of step at pair ${pairs}: ${a.id()} and ${b.id()}`);
    pairs++;
    letters += a.to - a.from + b.to - b.from;
    use(a, b);
  }
  if (expectedPairs && pairs !== expectedPairs) throw new Guard(`${pairs} read pairs, published ${expectedPairs}`);
  return { pairs, letters };
}

/** Count fragments showing each form of every site, one pass over a paired library. */
export async function countLibrary({ sites, r1, r2, expectedPairs }) {
  const roles = new Map();
  sites.forEach((site, s) => {
    for (const [role, words] of Object.entries(site.words)) for (const word of words) {
      if (!roles.has(word)) roles.set(word, []);
      roles.get(word).push({ s, role });
    }
  });
  const index = new WordIndex(roles.keys(), RULES.k);
  const uses = index.words.map((word) => roles.get(word));

  const kept = sites.map(() => new Map());        // junction fragments, one per distinct molecule
  const beside = sites.map(() => ({ R: 0, L: 0 }));
  let found = new Set();
  const hit = (id) => { found.add(id); };
  const { pairs, letters } = await eachPair(r1, r2, expectedPairs, (a, b) => {
    index.scan(a.buffer, a.from, a.to, hit);
    index.scan(b.buffer, b.from, b.to, hit);
    if (!found.size) return;

    const seen = new Map();
    for (const id of found) for (const { s, role } of uses[id]) {
      if (!seen.has(s)) seen.set(s, { joined: 0, left: 0, right: 0, R: 0, L: 0 });
      seen.get(s)[role]++;
    }
    for (const [s, n] of seen) {
      const enough = (role) => n[role] >= RULES.fragmentWords;
      const copy = enough('R') && !n.L ? 'R' : enough('L') && !n.R ? 'L' : 'none';
      if (copy !== 'none') beside[s][copy]++;
      if (!enough('joined') && !enough('left') && !enough('right')) continue;
      const ends = [a.text(a.from, a.from + 32), b.text(b.from, b.from + 32)].sort().join();
      if (!kept[s].has(ends)) kept[s].set(ends, { joined: enough('joined'), left: enough('left'), right: enough('right'), copy });
    }
    found = new Set();
  });

  const counts = sites.map((site, s) => {
    const out = { joined: 0, left: 0, right: 0, retained: 0, conflict: 0, beside: beside[s],
      copies: { joined: { R: 0, L: 0, none: 0 }, retained: { R: 0, L: 0, none: 0 } } };
    for (const f of kept[s].values()) {
      if (f.joined && (f.left || f.right)) { out.conflict++; continue; }
      const form = f.joined ? 'joined' : 'retained';
      out[form]++;
      if (f.left) out.left++;
      if (f.right) out.right++;
      out.copies[form][f.copy]++;
    }
    return { pos: site.pos, kind: site.kind, locus: site.locus, represents: Boolean(site.represents), ...out };
  });
  return { pairs, letters, counts };
}

export async function loadSites(path) {
  const summary = JSON.parse(await fs.readFile(path, 'utf8'));
  if (summary.stage !== 'sites') throw new Guard('Not a site list');
  if (JSON.stringify(summary.rules) !== JSON.stringify(RULES)) throw new Guard('The site list was made with other rules');
  return summary;
}
