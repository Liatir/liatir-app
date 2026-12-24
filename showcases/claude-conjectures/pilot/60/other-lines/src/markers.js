import { RULES, AREAS } from './rules.js';
import { queryAt } from '../../two-forms/src/reads.js';
import { countInGenome } from '../../two-forms/src/sites.js';
import { canonical } from '../../two-forms/src/words.js';

const LETTERS = ['A', 'C', 'G', 'T'];
const CODE = new Uint8Array(256).fill(4);
LETTERS.forEach((letter, i) => { CODE[letter.charCodeAt(0)] = i; });
export const median = (values) => { const s = [...values].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

/** Overlapping stretches are read once. */
export function stretchesOf(events) {
  const out = [];
  for (const e of [...events].sort((a, b) => a.contig.localeCompare(b.contig) || a.start - b.start)) {
    const start = Math.max(0, e.start - AREAS.margin);
    const stop = e.stop + AREAS.margin;
    const last = out.at(-1);
    if (last && last.contig === e.contig && start <= last.stop) last.stop = Math.max(last.stop, stop);
    else out.push({ contig: e.contig, start, stop });
  }
  return out;
}

/** The usual word around a letter, among long reads that carry this letter there. */
function wordOf(reads, from, pos, letter) {
  const half = RULES.k >> 1;
  const counts = new Map();
  let n = 0;
  for (let i = from; i < reads.length && reads[i].rs <= pos && n < AREAS.alleleReads; i++) {
    const read = reads[i];
    if (read.re <= pos) continue;
    const at = queryAt(read, pos);
    if (at === null || read.seq[at] !== letter || at < half || at + half >= read.seq.length) continue;
    const word = read.seq.latin1Slice(at - half, at + half + 1);
    counts.set(word, (counts.get(word) ?? 0) + 1);
    n++;
  }
  const [word, count] = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] ?? [null, 0];
  return word && count >= AREAS.alleleWordShare * n && !/[^ACGT]/.test(word) ? canonical(word) : null;
}

/** Positions of one stretch where the long reads hold two letters in similar numbers. */
export function discover({ reads, region }) {
  const size = region.stop - region.start;
  const counts = LETTERS.map(() => new Uint16Array(size));
  let longest = 0;
  for (const read of reads) {
    longest = Math.max(longest, read.re - read.rs);
    for (const { r, q, n } of read.blocks) {
      for (let i = Math.max(0, region.start - r); i < n && r + i < region.stop; i++) {
        const code = CODE[read.seq[q + i]];
        if (code < 4) counts[code][r + i - region.start]++;
      }
    }
  }
  const depth = (p) => counts[0][p] + counts[1][p] + counts[2][p] + counts[3][p];
  const typical = median(Array.from({ length: Math.floor(size / 1000) }, (_, i) => depth(i * 1000)));
  const markers = [];
  let last = -Infinity;
  let from = 0;
  for (let p = 0; p < size; p++) {
    if (p - last < AREAS.spacing) continue;
    const total = depth(p);
    if (total < RULES.depthLow * typical || total > RULES.depthHigh * typical) continue;
    const [first, second] = [0, 1, 2, 3].sort((a, b) => counts[b][p] - counts[a][p]);
    const pair = counts[first][p] + counts[second][p];
    const share = counts[second][p] / pair;
    if (pair < (1 - AREAS.snpOther) * total || share < AREAS.snpLow || share > AREAS.snpHigh) continue;
    const pos = region.start + p;
    while (from < reads.length && reads[from].rs < pos - longest) from++;
    const words = [first, second].sort().map((code) => [LETTERS[code], wordOf(reads, from, pos, LETTERS[code].charCodeAt(0))]);
    if (!words[0][1] || !words[1][1] || words[0][1] === words[1][1]) continue;
    markers.push({ pos, a: words[0][0], b: words[1][0], wordA: words[0][1], wordB: words[1][1] });
    last = p;
  }
  return { typicalDepth: typical, markers };
}

/** Keep markers whose two words each name one place: absent from the reference, or present once. */
export async function keepUnique(stretches, fasta) {
  const genome = await countInGenome(new Set(stretches.flatMap((s) => s.markers.flatMap((m) => [m.wordA, m.wordB]))), fasta);
  return stretches.map((s) => ({ ...s, found: s.markers.length, markers: s.markers.filter((m) => genome.get(m.wordA) <= 1 && genome.get(m.wordB) <= 1) }));
}
