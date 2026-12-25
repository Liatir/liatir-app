// Artificial long and short reads with known answers, built on the real reference stretch and markers.
// usage: node fixture.mjs <reference.fa> <snps.tsv> <output directory> <long|library name>
// Each part has its own random numbers, so parts can be made at the same time.
import { createWriteStream, promises as fs } from 'node:fs';
import { createGzip } from 'node:zlib';
import { join } from 'node:path';
import { RULES } from './src/rules.js';
import { readMarkers } from './src/sites.js';

const [fasta, snps, out, part] = process.argv.slice(2);
let state = 60;
const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const between = (a, b) => a + Math.floor(random() * (b - a));
const LETTERS = 'ACGT';
const novel = (n) => Array.from({ length: n }, () => LETTERS[between(0, 4)]).join('');
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A', N: 'N' };
const reverse = (s) => { let r = ''; for (let i = s.length - 1; i >= 0; i--) r += PAIR[s[i]]; return r; };

const text = await fs.readFile(fasta, 'latin1');
const head = text.indexOf(`>${RULES.contig}`);
const body = text.indexOf('\n', head) + 1;
const next = text.indexOf('\n>', body);
const chromosome = text.slice(body, next < 0 ? undefined : next).replace(/\s/g, '').toUpperCase();
const markers = readMarkers(await fs.readFile(snps, 'latin1'));
const copies = {};
for (const [name, key] of [['R', 'kept'], ['L', 'lost']]) {
  const bytes = Buffer.from(chromosome, 'latin1');
  for (const m of markers) bytes[m.pos] = m[key];
  copies[name] = bytes.toString('latin1');
}

// Each feature: share of molecules carrying the segment on each copy, and whether the reference has it.
const plan = [
  ...Array.from({ length: 12 }, (_, i) => ({ truth: 'candidate', inRef: i % 2 === 0, R: [0.08, 0.15, 0.25, 0.4, 0.75, 0.9][i % 6], L: 0.2 })),
  ...Array.from({ length: 10 }, (_, i) => ({ truth: 'control', inRef: i % 2 === 0, R: i % 4 < 2 ? 1 : 0, L: i % 4 < 2 ? 0 : 1 })),
  ...Array.from({ length: 4 }, () => ({ truth: 'repeat', tandem: true, R: 0.3, L: 0.3 })),
  ...Array.from({ length: 3 }, (_, i) => ({ truth: 'rare', inRef: i % 2 === 0, R: 0.01, L: 0.2 })),
  ...Array.from({ length: 3 }, (_, i) => ({ truth: 'lost copy only', inRef: i % 2 === 0, R: 0, L: 0.3 }))
];
for (let i = plan.length - 1; i > 0; i--) { const j = between(0, i + 1); [plan[i], plan[j]] = [plan[j], plan[i]]; }
const spacing = Math.floor((RULES.stop - RULES.start - 60000) / plan.length);
const features = plan.map((f, i) => {
  const pos = RULES.start + 30000 + i * spacing + between(0, 5000);
  const len = f.tandem ? 300 : between(200, 4000);
  const segment = f.inRef ? null : f.tandem ? chromosome.slice(pos - len, pos) : novel(len);
  return { ...f, pos, len, segment };
});

// Added segments lengthen the axis from which start points are drawn, so reads also begin inside them.
const added = features.filter((f) => !f.inRef);
const from = RULES.start - 20000;
const span = RULES.stop - RULES.start + 40000;
const axis = span + added.reduce((n, f) => n + f.len, 0);

/** One molecule of a copy, choosing each segment by its share. Null when its start does not exist, or touches a part the lost copy lacks (`gone`). */
function molecule(copy, length, shares, gone) {
  let start = from + between(0, axis - length);
  let seq = '';
  for (const f of added) {
    if (start < f.pos) break;
    if (start < f.pos + f.len) {
      if (random() >= shares(f, copy)) return null;
      seq = f.segment.slice(start - f.pos, start - f.pos + length);
      start = f.pos;
      break;
    }
    start -= f.len;
  }
  if (gone && copy === 'L' && start + length > gone[0] && start < gone[1]) return null;
  const inside = features.find((f) => f.inRef && start > f.pos && start < f.pos + f.len);
  if (inside && random() >= shares(inside, copy)) return null;
  let at = start;
  for (const f of features) {
    if (seq.length >= length) break;
    if (f.pos < at || (f.pos === at && seq.length)) continue;
    const need = length - seq.length;
    if (f.pos - at >= need) break;
    seq += copies[copy].slice(at, f.pos);
    at = f.pos;
    const has = random() < shares(f, copy);
    if (f.inRef) { if (!has) at += f.len; } else if (has) seq += f.segment;
  }
  if (seq.length < length) seq += copies[copy].slice(at, at + length - seq.length);
  return seq.slice(0, length);
}
const damage = (seq, rate) => {
  let r = '';
  let from = 0;
  for (let i = Math.floor(-Math.log(1 - random()) / rate); i < seq.length; i += 1 + Math.floor(-Math.log(1 - random()) / rate)) {
    r += seq.slice(from, i) + LETTERS[between(0, 4)];
    from = i + 1;
  }
  return r + seq.slice(from);
};
const writer = (name) => { const gz = createGzip({ level: 1 }); gz.pipe(createWriteStream(join(out, name))); return gz; };
const put = async (stream, lines) => { if (!stream.write(lines)) await new Promise((r) => stream.once('drain', r)); };
const finish = (stream) => new Promise((r) => { stream.on('close', r); stream.end(); });

await fs.mkdir(out, { recursive: true });
await fs.writeFile(join(out, 'truth.json'), JSON.stringify(features.map(({ segment, ...f }) => f), null, 2) + '\n');
state = [...part].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7);
if (part === 'long') {
  const long = writer('long.fastq.gz');
  for (let n = 0, total = 0; total < span * 100; n++) {
    const length = between(9000, 22000);
    total += length;
    const seq = damage(molecule(random() < 0.5 ? 'R' : 'L', length, (f, c) => f[c]) ?? '', 0.002);
    if (seq) await put(long, `@long${n}\n${random() < 0.5 ? seq : reverse(seq)}\n+\n${'I'.repeat(seq.length)}\n`);
  }
  await finish(long);
  process.exit();
}

const original = (f, c) => f[c];
const lose = (f, c) => (f.truth === 'candidate' ? 0 : f[c]);   // ordinary inheritance: one form is left
const libraries = {
  ancestor: { depth: 120, share: 0.5, shares: original },
  'keep-D5C3-45': { depth: 120, share: 0.997, shares: original }, 'keep-D5C3-81': { depth: 120, share: 0.997, shares: original },
  'lose-D5C3-45': { depth: 120, share: 0.997, shares: lose }, 'lose-D5C3-81': { depth: 120, share: 0.997, shares: lose },
  'H3C4-68': { depth: 80, share: 0.5, shares: original }, 'H3C4-133': { depth: 80, share: 0.5, shares: original },
  // For ../one-copy: a line without the lost copy from 1.2 to 2.7 Mb, read as two libraries.
  ...Object.fromEntries(['keep', 'lose'].flatMap((kind) => [1, 2].map((n) => [`one-${kind}-${n}`,
    { depth: 50, share: 0.5, shares: kind === 'keep' ? original : lose, gone: [1200000, 2700000] }])))
};
{
  const [name, lib] = [part, libraries[part]];
  const [r1, r2] = [writer(`${name}_1.fastq.gz`), writer(`${name}_2.fastq.gz`)];
  for (let n = 0; n < (span * lib.depth) / 502; n++) {
    const length = between(400, 700);
    let seq = molecule(random() < lib.share ? 'R' : 'L', length, lib.shares, lib.gone);
    if (!seq) continue;
    if (random() < 0.5) seq = reverse(seq);
    const q = 'I'.repeat(251);
    await put(r1, `@${name}.${n} 1\n${damage(seq.slice(0, 251), 0.003)}\n+\n${q}\n`);
    await put(r2, `@${name}.${n} 2\n${damage(reverse(seq.slice(-251)), 0.003)}\n+\n${q}\n`);
  }
  await Promise.all([finish(r1), finish(r2)]);
}
console.log(`${features.length} features, ${markers.length} markers`);
