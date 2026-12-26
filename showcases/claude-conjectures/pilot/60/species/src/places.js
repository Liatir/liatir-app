import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { PLACES } from './rules.js';

const text = (genome, c, from, to) => genome.text.latin1Slice(c.start + Math.max(0, from), c.start + Math.min(c.length, to));
export const contigsOf = (genome) => new Map(genome.contigs.map((c) => [c.name, c]));

/** The letters beside a site, joined without the segment. */
export function besideOf(genome, contigs, site) {
  const c = contigs.get(site.contig);
  const left = text(genome, c, site.pos - PLACES.beside, site.pos);
  return { left, right: text(genome, c, site.end, site.end + PLACES.beside), junction: left.length };
}

/** Where one alignment puts the junction, and how many letters the other genome has there that this one lacks. */
export function follow({ junction, qs, qe, length, strand, ts, te, cigar }) {
  if (junction - qs < PLACES.minBeside || qe - junction < PLACES.minBeside) return null;
  // On the other strand the alignment runs from the end of the query back.
  let q = strand === '+' ? qs : length - qe;
  let t = ts;
  const goal = strand === '+' ? junction : length - junction;
  let pos = null;
  let extra = 0;
  for (const [, size, op] of cigar.matchAll(/(\d+)([MID=X])/g)) {
    const n = Number(size);
    if (op === 'D') { if (Math.abs(q - goal) <= PLACES.slack && n >= 50) extra += n; if (pos === null && q >= goal) pos = t; t += n; continue; }
    if (op === 'I') { q += n; continue; }
    if (pos === null && q + n >= goal) pos = t + goal - q;
    q += n; t += n;
  }
  return pos === null ? null : { pos, extra };
}

/** Places of the other genome for every site, from the PAF file of minimap2. */
export async function readPlaces(paf, sites) {
  const places = sites.map(() => []);
  for await (const line of createInterface({ input: createReadStream(paf), crlfDelay: Infinity })) {
    const [name, length, qs, qe, strand, contig, , ts, te, , , , ...tags] = line.split('\t');
    const tag = (key) => tags.find((x) => x.startsWith(key))?.slice(key.length);
    const site = sites[Number(name)];
    const found = follow({ junction: site.junction, qs: Number(qs), qe: Number(qe), length: Number(length), strand, ts: Number(ts), te: Number(te), cigar: tag('cg:Z:') });
    if (found) places[Number(name)].push({ contig, strand, ...found, different: Number(tag('de:f:')) });
  }
  return places;
}
