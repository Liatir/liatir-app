// Artificial reads with known answers, on a stretch of the real reference and its markers: the founding culture in long and in
// short reads, and four lines. Same keeps every share. Settled has one form left. One and Two lost a chromosome copy from 1.2 to
// 2.7 Mb: in One the segments sit on the same genome, in Two on a second genome that still has both copies.
// usage: node fixture.mjs <reference.fa> <snps.tsv> <output directory> <long|ancestor|Same-1|Settled-1|One-1|Two-1>
import { createWriteStream, promises as fs } from 'node:fs';
import { createGzip } from 'node:zlib';
import { join } from 'node:path';
import { RULES } from '../two-forms/src/rules.js';
import { readMarkers } from '../two-forms/src/sites.js';

const [fasta, snps, out, part] = process.argv.slice(2);
let state = 77;
const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const between = (a, b) => a + Math.floor(random() * (b - a));
const letters = (n) => Array.from({ length: n }, () => 'ACGT'[between(0, 4)]).join('');
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A', N: 'N' };
const reverse = (s) => { let r = ''; for (let i = s.length - 1; i >= 0; i--) r += PAIR[s[i]]; return r; };
const damage = (seq, rate) => { let [r, from] = ['', 0]; for (let i = Math.floor(-Math.log(1 - random()) / rate); i < seq.length; i += 1 + Math.floor(-Math.log(1 - random()) / rate)) { r += seq.slice(from, i) + 'ACGT'[between(0, 4)]; from = i + 1; } return r + seq.slice(from); };

const text = await fs.readFile(fasta, 'latin1');
const body = text.indexOf('\n', text.indexOf(`>${RULES.contig}`)) + 1;
const chromosome = text.slice(body, text.indexOf('\n>', body) + 1 || undefined).replace(/\s/g, '').toUpperCase();
const markers = readMarkers(await fs.readFile(snps, 'latin1'));
const copies = Object.fromEntries([['A', 'kept'], ['B', 'lost']].map(([name, key]) => {
  const bytes = Buffer.from(chromosome, 'latin1');
  for (const m of markers) bytes[m.pos] = m[key];
  return [name, bytes.toString('latin1')];
}));
const [from, to] = [RULES.start - 20000, RULES.stop + 20000];
const features = Array.from({ length: 62 }, (_, i) => ({ pos: 1020000 + i * 31000 + between(0, 4000), segment: letters(between(120, 900)),
  ...(i % 3 === 2 ? { truth: 'control', A: (i / 3 | 0) % 2, B: 1 - (i / 3 | 0) % 2 } : { truth: 'candidate', A: [0.06, 0.08, 0.1, 0.15, 0.2][i % 5], B: [0.1, 0.06, 0.15, 0.08, 0.2][i % 5] }) }));
await fs.mkdir(out, { recursive: true });
if (part === 'long') await fs.writeFile(join(out, 'truth.json'), JSON.stringify(features.map(({ segment, ...f }) => ({ ...f, len: segment.length }))) + '\n');

state = [...part].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7);
const gone = (copy, at, length) => copy === 'B' && at + length > 1200000 && at < 2700000;
function molecule(length) {
  const [copy, at] = [random() < 0.5 ? 'A' : 'B', between(from, to - length)];
  const second = part === 'Two-1' && random() < 0.1;       // the second genome has every segment and both copies
  if ((part === 'One-1' || (part === 'Two-1' && !second)) && gone(copy, at, length)) return null;
  const share = (f) => (f.truth === 'control' ? f[copy] : part === 'Two-1' ? Number(second) : part === 'Settled-1' ? 0 : f[copy]);
  let [seq, r] = ['', at];
  for (const f of features) {
    if (f.pos <= at) continue;
    if (f.pos - r >= length - seq.length) break;
    seq += copies[copy].slice(r, f.pos);
    r = f.pos;
    if (random() < share(f)) seq += f.segment;
  }
  return (seq + copies[copy].slice(r, r + Math.max(0, length - seq.length))).slice(0, length);
}
const writer = (name) => { const gz = createGzip({ level: 1 }); gz.pipe(createWriteStream(join(out, name))); return gz; };
const put = async (stream, lines) => { if (!stream.write(lines)) await new Promise((r) => stream.once('drain', r)); };
if (part === 'long') {
  const long = writer('long.fastq.gz');
  for (let [n, total] = [0, 0]; total < (to - from) * 200; n++) {
    const length = between(9000, 22000);
    total += length;
    const seq = damage(molecule(length), 0.002);
    await put(long, `@long${n}\n${random() < 0.5 ? seq : reverse(seq)}\n+\n${'I'.repeat(seq.length)}\n`);
  }
  long.end();
} else {
  const [r1, r2] = [writer(`${part}_1.fastq.gz`), writer(`${part}_2.fastq.gz`)];
  const q = 'I'.repeat(151);
  for (let n = 0; n < ((to - from) * 200) / 302; n++) {
    // Cut from a longer molecule, so that a fragment can also begin inside a segment.
    const length = between(300, 600);
    const whole = molecule(length + 1200);
    if (!whole) continue;
    const cut = between(0, 1200);
    let seq = whole.slice(cut, cut + length);
    if (random() < 0.5) seq = reverse(seq);
    await put(r1, `@${part}.${n} 1\n${damage(seq.slice(0, 151), 0.003)}\n+\n${q}\n`);
    await put(r2, `@${part}.${n} 2\n${damage(reverse(seq.slice(-151)), 0.003)}\n+\n${q}\n`);
  }
  r1.end(); r2.end();
}
