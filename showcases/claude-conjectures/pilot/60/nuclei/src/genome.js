import { promises as fs } from 'node:fs';

/** A FASTA file as one text of upper-case letters. Sequences are kept apart by one N, which no word crosses. */
export async function readGenome(fasta) {
  const text = await fs.readFile(fasta);
  const contigs = [];
  let at = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === 62) {
      const end = text.indexOf(10, i);
      if (contigs.length) { contigs.at(-1).length = at - contigs.at(-1).start; text[at++] = 78; }
      contigs.push({ name: text.latin1Slice(i + 1, end).split(/\s/)[0], start: at });
      i = end;
    } else if (text[i] > 32) text[at++] = text[i] > 96 ? text[i] - 32 : text[i];
  }
  contigs.at(-1).length = at - contigs.at(-1).start;
  return { text: text.subarray(0, at), contigs };
}

/** Bins of equal size on every sequence, numbered through. */
export function binsOf(contigs, size) {
  let total = 0;
  const first = contigs.map((c) => { const n = total; total += Math.ceil(c.length / size); return n; });
  return { total, first, of: (c, pos) => first[c] + Math.floor(pos / size), contigOf: Int32Array.from({ length: total }, (_, b) => first.findLastIndex((f) => f <= b)) };
}
