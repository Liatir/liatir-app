// Artificial accurate and Nanopore-like reads with known answers, on the real reference stretch and markers of step 1.
// The line lost a copy from 1.2 to 2.7 Mb. "keep" data hold both forms, "lose" data one.
// usage: node fixture.mjs <reference.fa> <snps.tsv> <output directory> <accurate|keep-1|keep-2|lose-1|lose-2>
import { createWriteStream, promises as fs } from 'node:fs';
import { createGzip } from 'node:zlib';
import { join } from 'node:path';
import { RULES } from '../two-forms/src/rules.js';
import { readMarkers } from '../two-forms/src/sites.js';

const [fasta, snps, out, part] = process.argv.slice(2);
let state = 61;
const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const between = (a, b) => a + Math.floor(random() * (b - a));
const letters = (n) => Array.from({ length: n }, () => 'ACGT'[between(0, 4)]).join('');
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A', N: 'N' };
const reverse = (s) => { let r = ''; for (let i = s.length - 1; i >= 0; i--) r += PAIR[s[i]]; return r; };

const text = await fs.readFile(fasta, 'latin1');
const body = text.indexOf('\n', text.indexOf(`>${RULES.contig}`)) + 1;
const chromosome = text.slice(body, text.indexOf('\n>', body) + 1 || undefined).replace(/\s/g, '').toUpperCase();
const markers = readMarkers(await fs.readFile(snps, 'latin1'));
const copies = Object.fromEntries([['R', 'kept'], ['L', 'lost']].map(([name, key]) => {
  const bytes = Buffer.from(chromosome, 'latin1');
  for (const m of markers) bytes[m.pos] = m[key];
  return [name, bytes.toString('latin1')];
}));

// R and L: share of molecules with the segment on the kept and on the lost copy. A linked neighbour repeats the first form.
const SHARES = [0.08, 0.15, 0.3, 0.6, 0.85];
const plan = [
  ...Array.from({ length: 10 }, (_, i) => ({ truth: 'candidate', pair: i % 2 ? 'linked' : 'independent', R: SHARES[i >> 1], L: 0.2 })),
  ...Array.from({ length: 3 }, (_, i) => ({ truth: 'candidate', R: SHARES[i], L: 0.2 })),
  ...Array.from({ length: 9 }, (_, i) => ({ truth: 'control', R: i % 2, L: 1 - (i % 2) })),
  ...Array.from({ length: 2 }, () => ({ truth: 'repeat', tandem: true, R: 0.3, L: 0.3 }))
];
for (let i = plan.length - 1; i > 0; i--) { const j = between(0, i + 1); [plan[i], plan[j]] = [plan[j], plan[i]]; }
const step = Math.floor(1440000 / plan.length);
const features = plan.flatMap((f, i) => {
  const place = (pos) => {
    const [len, inRef] = [f.tandem ? 300 : between(150, 2500), !f.tandem && random() < 0.5];
    return { ...f, pos, len, inRef, segment: inRef ? null : f.tandem ? chromosome.slice(pos - len, pos) : letters(len) };
  };
  const first = place(1230000 + i * step + between(0, 5000));
  return f.pair ? [first, { ...place(first.pos + first.len + between(2000, 9000)), second: true }] : [first];
});
await fs.mkdir(out, { recursive: true });
await fs.writeFile(join(out, 'truth.json'), JSON.stringify(features.map(({ segment, ...f }) => f), null, 2) + '\n');

const [from, to] = [RULES.start - 20000, RULES.stop + 20000];
/** One molecule of a copy, or null where the line has lost it. */
function molecule(copy, length, share, gone) {
  let at = between(from, to - length);
  if (gone && copy === 'L' && at + length > 1200000 && at < 2700000) return null;
  let seq = '';
  let before = null;
  for (const f of features) {
    if (f.pos + (f.inRef ? f.len : 0) <= at) { before = null; continue; }
    if (f.pos - at >= length - seq.length) break;
    const has = f.second && f.pair === 'linked' && before !== null ? before : random() < share(f, copy);
    before = has;
    if (at < f.pos) { seq += copies[copy].slice(at, f.pos); at = f.pos; }
    if (f.inRef && !has) at = f.pos + f.len;
    if (!f.inRef && has) seq += f.segment;
  }
  return (seq + copies[copy].slice(at, at + Math.max(0, length - seq.length))).slice(0, length);
}
/** Misread letters, and runs of missing or added letters, in equal numbers. */
function damage(seq, rate, gaps) {
  const next = () => 1 + Math.floor(-Math.log(1 - random()) / rate);
  let [r, done] = ['', 0];
  for (let i = next(); i < seq.length; i += next()) {
    r += seq.slice(done, i);
    const kind = gaps ? between(0, 3) : 0;
    const size = kind ? 1 + Math.floor(-Math.log(1 - random()) / 0.7) : 1;
    if (kind !== 1) r += letters(size);          // a wrong or an added letter
    done = i = kind === 2 ? i : i + size;
  }
  return r + seq.slice(done);
}

const [kind, number] = part.split('-');
const share = kind === 'lose' ? (f, copy) => (f.truth === 'candidate' ? Math.round(f[copy]) : f[copy]) : (f, copy) => f[copy];
const library = kind === 'accurate' ? { depth: 100, lengths: [9000, 22000], rate: 0.002 } : { depth: number === '1' ? 180 : 60, lengths: [4000, 60000], rate: 0.08, gone: true };
state = [...part].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7);
const gz = createGzip({ level: 1 });
gz.pipe(createWriteStream(join(out, `${part}.fastq.gz`)));
let reads = 0;
for (let total = 0; total < (to - from) * library.depth;) {
  const length = between(...library.lengths);
  total += length;
  let seq = molecule(random() < 0.5 ? 'R' : 'L', length, share, library.gone);
  if (!seq) continue;
  seq = damage(random() < 0.5 ? seq : reverse(seq), library.rate, kind !== 'accurate');
  if (!gz.write(`@${part}.${reads++}\n${seq}\n+\n${'I'.repeat(seq.length)}\n`)) await new Promise((r) => gz.once('drain', r));
}
gz.end();
console.log(`${part}: ${reads} reads, ${features.length} features`);
