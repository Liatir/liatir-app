// Artificial nuclei with known answers: three chromosomes of random letters in two copies, long molecules, and libraries of
// contacts in which the rare segments sit in the same nuclei (together), in different ones (apart), or half and half (half).
// usage: node fixture.mjs <output directory> <genome|together|apart|half> [pairs]
import { createWriteStream, promises as fs } from 'node:fs';
import { createGzip, gzipSync } from 'node:zlib';
import { once } from 'node:events';
import { join } from 'node:path';

const [out, part, many = '4000000'] = process.argv.slice(2);
let state;
const seed = (text) => { state = [...text].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7); };
const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const between = (a, b) => a + Math.floor(random() * (b - a));
const letters = (n) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) { const x = random(); b[i] = x < 0.35 ? 65 : x < 0.5 ? 67 : x < 0.65 ? 71 : 84; } return b.toString('latin1'); };
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A' };
const reverse = (s) => { let r = ''; for (let i = s.length - 1; i >= 0; i--) r += PAIR[s[i]]; return r; };
const change = (seq, rate) => { const b = Buffer.from(seq, 'latin1'); for (let i = -1; (i += 1 + Math.floor(-Math.log(1 - random()) / rate)) < b.length;) b[i] = 'ACGT'.charCodeAt(('ACGT'.indexOf(String.fromCharCode(b[i])) + between(1, 4)) % 4); return b.toString('latin1'); };

seed('genome');
const [CONTIGS, SIZE, STEP, HELD] = [3, 1500000, 25000, 0.1];      // a tenth of the nuclei holds a segment
const family = letters(700);                                      // a mobile element with copies elsewhere
const twin = letters(500);
const plan = Array.from({ length: CONTIGS * 57 }, (_, i) => {
  const kind = i % 57 < 33 ? 'segment' : i % 57 < 53 ? 'ordinary' : ['mobile element', 'repeat', 'alike', 'alike'][i % 57 - 53];
  return { kind, contig: Math.floor(i / 57), copies: kind === 'ordinary' ? ['AB'[i % 2]] : i % 3 ? ['A', 'B'] : ['A'], order: random() };
}).sort((a, b) => a.contig - b.contig || a.order - b.order);
const base = Array.from({ length: CONTIGS }, () => letters(SIZE));
const extras = plan.map(({ order, ...f }, i) => {
  const pos = 30000 + (i % 57) * STEP + between(0, 5000);
  const text = { 'mobile element': () => family, repeat: () => base[f.contig].slice(pos - 150, pos).repeat(2), alike: () => change(twin, 0.05) }[f.kind]?.() ?? letters(f.kind === 'segment' ? between(300, 2200) : between(120, 900));
  return { ...f, id: i, pos, text };
});
for (let c = 0; c < CONTIGS; c++) base[c] = base[c].slice(0, 5000) + family + base[c].slice(5000 + family.length);
const rare = (f) => f.kind !== 'ordinary';

/** One chromosome copy with every extra piece it can hold, and where they lie. */
const whole = Object.fromEntries(['A', 'B'].map((copy) => [copy, base.map((text, c) => {
  const plain = change(text, 0.007);
  let [seq, from] = ['', 0];
  const spans = [];
  for (const f of extras.filter((x) => x.contig === c && x.copies.includes(copy))) {
    seq += plain.slice(from, f.pos);
    if (rare(f)) spans.push({ from: seq.length, to: seq.length + f.text.length, id: f.id });
    seq += f.text;
    from = f.pos;
  }
  return { seq: seq + plain.slice(from), spans };
})]));

/** Letters of one nucleus from a point on, or null when the point lies in a segment that the nucleus lacks. */
function piece({ seq, spans }, from, length, holds) {
  let text = '';
  let at = from;
  for (const s of spans) {
    if (s.to <= from || holds(s.id)) continue;
    if (s.from <= from) return null;
    if (at + length - text.length <= s.from) break;
    text += seq.slice(at, s.from);
    at = s.to;
  }
  return text + seq.slice(at, at + length - text.length);
}
/** Which segments a nucleus holds. */
const nucleus = (mode) => {
  const all = random() < HELD;
  const own = new Map();
  return (id) => {
    if (mode === 'together' || (mode === 'half' && id % 2)) return all;
    if (!own.has(id)) own.set(id, random() < HELD);
    return own.get(id);
  };
};

const file = (name) => { const gz = createGzip({ level: 1 }); const to = createWriteStream(join(out, name)); gz.pipe(to); return { put: async (text) => { if (!gz.write(text)) await once(gz, 'drain'); }, end: async () => { gz.end(); await once(to, 'finish'); } }; };
await fs.mkdir(out, { recursive: true });
if (part === 'genome') {
  await fs.writeFile(join(out, 'reference.fasta.gz'), gzipSync(base.map((s, c) => `>chr${c + 1}\n${s}\n`).join('')));
  await fs.writeFile(join(out, 'truth.json'), JSON.stringify(extras.map(({ contig, ...f }) => ({ contig: `chr${contig + 1}`, ...f }))) + '\n');
  const reads = file('long.fastq.gz');
  for (let n = 0, sum = 0; sum < 130 * CONTIGS * SIZE; n++) {
    const from = whole[random() < 0.5 ? 'A' : 'B'][between(0, CONTIGS)];
    const length = Math.max(3000, Math.round(9000 + 2500 * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())));
    const text = piece(from, between(0, from.seq.length - 3000), length, nucleus('together'));
    if (!text) continue;
    const seq = change(random() < 0.5 ? text : reverse(text), 0.001);
    await reads.put(`@m${n}\n${seq}\n+\n${'I'.repeat(seq.length)}\n`);
    sum += seq.length;
  }
  await reads.end();
} else {
  seed(part);
  const [one, two] = [file(`${part}_1.fastq.gz`), file(`${part}_2.fastq.gz`)];
  const size = whole.A[0].seq.length;
  let last = null;
  for (let n = 0; n < Number(many);) {
    if (!last || random() > 0.1) {          // a tenth of the pairs are copies of the one before
      const holds = nucleus(part);
      const place = () => [whole[random() < 0.5 ? 'A' : 'B'][between(0, CONTIGS)], between(0, size)];
      const [x, at] = place();
      const kind = random();
      const [y, next] = kind < 0.4 ? [x, at + 300] : kind < 0.5 ? [x, at + between(2000, 200000)] : place();
      const [l1, l2] = [between(20, 300), between(20, 300)];
      const [p, q] = [piece(x, at, l1, holds), piece(y, next, l2, holds)];
      if (p === null || q === null) continue;
      const text = p + (random() < 0.5 ? q : reverse(q));
      if (text.length < 100) continue;
      last = random() < 0.5 ? text : reverse(text);
    }
    const [r1, r2] = [last.slice(0, 68), reverse(last.slice(-68))].map((r) => change(r, 0.002));
    n++;
    await one.put(`@p${n}/1\n${r1}\n+\n${'I'.repeat(r1.length)}\n`);
    await two.put(`@p${n}/2\n${r2}\n+\n${'I'.repeat(r2.length)}\n`);
  }
  await Promise.all([one.end(), two.end()]);
}
