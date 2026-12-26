// Artificial animals with known answers: a genome of random letters in two copies, read in molecules of about 9,000 letters
// that were copied before sequencing. The animals: a finds the sites, b holds both forms, c one form only, d is two animals in
// one tube, e is a more distant animal with both forms.
// usage: node fixture.mjs <output directory> <a|b|c|d|e>
import { createWriteStream, promises as fs } from 'node:fs';
import { createGzip } from 'node:zlib';
import { join } from 'node:path';

const [out, part] = process.argv.slice(2);
let state;
const seed = (text) => { state = [...text].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7); };
const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const between = (a, b) => a + Math.floor(random() * (b - a));
const letters = (n) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) { const x = random(); b[i] = x < 0.35 ? 65 : x < 0.5 ? 67 : x < 0.65 ? 71 : 84; } return b.toString('latin1'); };
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A' };
const reverse = (s) => { let r = ''; for (let i = s.length - 1; i >= 0; i--) r += PAIR[s[i]]; return r; };
/** Change letters at the given rate. */
const change = (seq, rate) => { const b = Buffer.from(seq, 'latin1'); for (let i = 0; (i += 1 + Math.floor(-Math.log(1 - random()) / rate)) < b.length;) b[i] = 'ACGT'.charCodeAt(('ACGT'.indexOf(String.fromCharCode(b[i])) + between(1, 4)) % 4); return b.toString('latin1'); };

seed('genome');
const [CONTIGS, SIZE, GAP] = [3, 2400000, 60000];
const family = letters(900);        // a mobile element with copies elsewhere
const SHARES = [0.08, 0.1, 0.13, 0.16, 0.2];
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
// A and B: share of molecules that carry the segment on each copy.
const plan = [
  ...many(30, (i) => ({ truth: 'candidate', A: SHARES[i % 5], B: i % 3 ? SHARES[(i + 2) % 5] : 0 })),
  ...many(26, (i) => ({ truth: 'control', A: i % 2, B: 1 - (i % 2) })),
  ...many(10, () => ({ truth: 'everywhere', A: 1, B: 1 })),                                 // copying skips some of these
  ...many(6, () => ({ truth: 'missing in few', A: 0.9, B: 0.9 })),
  ...many(6, () => ({ truth: 'extra copy', A: 0.5, B: 0 })),
  ...many(6, () => ({ truth: 'false neighbour', A: 0, B: 0 })),
  ...many(6, () => ({ truth: 'mobile element', A: 0.12, B: 0.12, segment: family })),
  ...many(6, () => ({ truth: 'repeat', A: 0.15, B: 0.15, tandem: true }))
];
for (let i = plan.length - 1; i > 0; i--) { const j = between(0, i + 1); [plan[i], plan[j]] = [plan[j], plan[i]]; }
const base = many(CONTIGS, () => letters(SIZE));
const features = plan.map((f, i) => {
  const [contig, pos] = [i % CONTIGS, GAP + Math.floor(i / CONTIGS) * GAP + between(0, 10000)];
  const segment = f.segment ?? (f.tandem ? base[contig].slice(pos - 150, pos).repeat(2) : letters(between(120, 1500)));
  return { ...f, contig, pos, len: segment.length, segment, foreign: f.truth === 'false neighbour' ? letters(8000) : null };
});
for (let i = 0; i < 6; i++) { const [c, at] = [i % CONTIGS, SIZE - 30000 * (i + 1)]; base[c] = base[c].slice(0, at) + family + base[c].slice(at + family.length); }
await fs.mkdir(out, { recursive: true });
if (part === 'a') await fs.writeFile(join(out, 'truth.json'), JSON.stringify(features.map(({ foreign, ...f }) => f)) + '\n');
const ordinary = { A: base.map((s) => change(s, 0.007)), B: base.map((s) => change(s, 0.007)) };
seed(`variant ${part === 'd' ? 'd' : 'e'}`);
const other = { A: ordinary.A.map((s) => change(s, 0.004)), B: ordinary.B.map((s) => change(s, 0.004)) };

seed(`molecules ${part}`);
const share = (f, copy) => (part === 'c' && f.truth === 'candidate' ? 0 : f[copy]);
/** One molecule, and what a copy of it that skipped a segment would look like. Two in a hundred switch chromosome copy. */
function molecule(genome) {
  const contig = between(0, CONTIGS);
  const length = Math.max(3000, Math.round(9000 + 2500 * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())));
  const start = between(0, SIZE - length);
  const copy = random() < 0.5 ? 'A' : 'B';
  const turn = random() < 0.02 ? between(start, start + length) : Infinity;
  const mine = features.filter((f) => f.contig === contig && f.pos > start && f.pos < start + length);
  const neighbour = mine.find((f) => f.foreign && f.pos - start > 700 && random() < 0.1);
  const at = (pos) => (pos < turn ? copy : copy === 'A' ? 'B' : 'A');
  const plain = (from, to) => (to <= turn ? genome[copy][contig].slice(from, to) : from >= turn ? genome[at(from)][contig].slice(from, to)
    : genome[copy][contig].slice(from, turn) + genome[at(turn)][contig].slice(turn, to));
  let [seq, skipped, from] = ['', '', start];
  if (neighbour) {        // another piece of DNA that matches only from 700 letters before the site on
    seq = neighbour.foreign.slice(-Math.max(1, neighbour.pos - 700 - start)) + plain(neighbour.pos - 700, neighbour.pos) + neighbour.segment;
    return { seq: seq + plain(neighbour.pos, start + length), skipped: null };
  }
  for (const f of mine) {
    const [text, has] = [plain(from, f.pos), random() < share(f, at(f.pos))];
    seq += text + (has ? f.segment : '');
    skipped += text + (has && f.truth !== 'everywhere' ? f.segment : '');
    from = f.pos;
  }
  const rest = plain(from, start + length);
  return { seq: seq + rest, skipped: skipped + rest };
}

const gz = createGzip({ level: 1 });
gz.pipe(createWriteStream(join(out, `${part}.fastq.gz`)));
let reads = 0;
async function write(seq) {
  const text = change(random() < 0.5 ? seq : reverse(seq), 0.002);
  if (!gz.write(`@${part}/${reads++}\n${text}\n+\n${'I'.repeat(text.length)}\n`)) await new Promise((r) => gz.once('drain', r));
}
for (let total = 0; total < CONTIGS * SIZE * 180;) {
  const { seq, skipped } = molecule(part === 'e' || (part === 'd' && random() < 0.3) ? other : ordinary);
  total += seq.length;
  await write(seq);
  while (random() < 0.15) await write((skipped !== null && random() < 0.3 ? skipped : seq).slice(between(0, 4), between(0, 4) ? -between(1, 4) : undefined));
}
gz.end();
console.log(`${part}: ${reads} reads, ${features.length} features`);
