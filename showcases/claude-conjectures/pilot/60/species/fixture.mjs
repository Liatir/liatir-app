// Artificial pairs of species with known answers, written as the records and genomes that the test on single animals leaves.
//   OLDX, OLDY     most rare segments are shared, and changed since the split like the letters beside them
//   NEWX, NEWY     the rare segments of each are its own
//   SAMEX, SAMEY   shared without any change, as after a mix-up of samples
// The ends of the segments of OLDX and OLDY share a pattern. Those of the others do not.
// usage: node fixture.mjs <working directory> <directory for the genomes>
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GENOME, LIMITS } from '../single-animals/src/rules.js';

const [work, out] = process.argv.slice(2);
let state = 60;
const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const between = (a, b) => a + Math.floor(random() * (b - a));
const letters = (n) => { let s = ''; for (let i = 0; i < n; i++) { const x = random(); s += x < 0.35 ? 'A' : x < 0.5 ? 'C' : x < 0.65 ? 'G' : 'T'; } return s; };
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A' };
const reverse = (s) => { let r = ''; for (let i = s.length - 1; i >= 0; i--) r += PAIR[s[i]]; return r; };
const change = (seq, rate) => { if (!rate) return seq; const b = Buffer.from(seq, 'latin1'); for (let i = -1; (i += 1 + Math.floor(-Math.log(1 - random()) / rate)) < b.length;) b[i] = 'ACGT'.charCodeAt(('ACGT'.indexOf(String.fromCharCode(b[i])) + between(1, 4)) % 4); return b.toString('latin1'); };

const [CONTIGS, SIZE, STEP] = [4, 1200000, 20000];
const PATTERN = 'TACCGTAAGC';
const end = () => [...PATTERN].map((l) => (random() < 0.8 ? l : letters(1))).join('');
await fs.mkdir(join(work, 'single-animals'), { recursive: true });
await fs.mkdir(out, { recursive: true });

for (const pair of ['OLD', 'NEW', 'SAME']) {
  const base = Array.from({ length: CONTIGS }, () => letters(SIZE));
  const plan = base.flatMap((_, contig) => Array.from({ length: SIZE / STEP - 2 }, (_, i) => {
    const kind = i % 5 < 2 ? 'candidate' : 'control';
    const middle = letters(between(120, 900));
    return { contig, kind, owner: i % 2 ? 'X' : 'Y', pos: (i + 1) * STEP + between(0, 5000), segment: kind === 'candidate' && pair === 'OLD' ? end() + middle + reverse(end()) : middle };
  }));
  for (const which of ['X', 'Y']) {
    const group = pair + which;
    const sites = [];
    const genome = base.map((text, contig) => {
      const flip = which === 'Y' && contig % 2;
      const plain = change(text, 0.0125);
      let [seq, from] = ['', 0];
      const mine = [];
      for (const f of plan.filter((x) => x.contig === contig)) {
        seq += plain.slice(from, f.pos);
        from = f.pos;
        const segment = change(f.segment, pair === 'SAME' ? 0 : 0.0125);
        const luck = random();
        // Each species has ordinary insertions of its own on one chromosome copy. In the other species some lie on both, few on one again.
        // A rare one is found in 3 lists of 4.
        const there = f.kind === 'candidate' ? pair !== 'NEW' && luck < 0.75 : which === f.owner || luck < 0.05;
        if (f.kind === 'control' && !there && luck > 0.9) { seq += segment; continue; }
        if (there) mine.push({ kind: f.kind, segment, pos: seq.length });
      }
      seq += plain.slice(from);
      if (pair === 'NEW') for (let i = 0; i < 24; i++) mine.push({ kind: 'candidate', segment: letters(between(120, 900)), pos: 30000 + i * 48000 + between(0, 9000) });
      for (const s of mine.sort((a, b) => a.pos - b.pos)) {
        const pos = flip ? seq.length - s.pos : s.pos;
        const tally = s.kind === 'candidate' ? { A: { with: 2, without: 28, n: 30, other: 0 }, B: { with: 3, without: 27, n: 30, other: 0 } } : { A: { with: 30, without: 0, n: 30, other: 0 }, B: { with: 0, without: 30, n: 30, other: 0 } };
        sites.push({ type: 'I', pos, end: pos, len: s.segment.length, contig: `c${contig}`, segment: flip ? reverse(s.segment) : s.segment, kind: s.kind, pooled: s.kind === 'candidate' ? 5 / 60 : 0.5, tally, rows: [], reasons: [] });
      }
      return flip ? reverse(seq) : seq;
    });
    const fasta = genome.map((s, i) => `>c${i}\n${s}\n`).join('');
    await fs.writeFile(join(out, `${group}.fasta.gz`), gzipSync(fasta));
    const record = (name, value, rules) => fs.writeFile(join(work, 'single-animals', `${name}.json`), JSON.stringify({ synthetic: true, ...value, rules }));
    await record(`assemble-${group}-a`, { fastaSha256: createHash('sha256').update(fasta).digest('hex') }, GENOME);
    await record(`look-${group}-a`, { contigs: genome.map((s, i) => ({ name: `c${i}`, length: s.length, own: true })) }, LIMITS);
    await record(`sites-${group}-a-1`, { part: '1/1', sites }, LIMITS);
  }
}
