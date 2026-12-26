import { eachPair } from '../../two-forms/src/count.js';
import { Places, Seen, K } from './places.js';
import { binsOf } from './genome.js';
import { CONTACT } from './rules.js';

/** The genome and the words of the listed sites in one table. A site's words get places of their own, after the genome. */
export function indexOf({ genome, sites, bits }) {
  const index = new Places(bits);
  index.add(genome.text, 0, genome.text.length, 0);
  const owner = [];
  sites.forEach((site, i) => { for (const word of site.words) {
    index.add(Buffer.from(word, 'latin1'), 0, K, genome.text.length + owner.length);
    owner.push(i);
  } });
  return { index, owner: Int32Array.from(owner) };
}

/**
 * Walk a library of contacts. A pair of reads is cut into the pieces of DNA that its words name. Two pieces that lie far
 * apart in the genome were joined because they lay together in a nucleus.
 */
export async function readContacts({ genome, sites, bits = 28, seenBits = 27, r1, r2, expectedPairs }) {
  const { index, owner } = indexOf({ genome, sites, bits });
  const { contigs, text } = genome;
  const bins = binsOf(contigs, CONTACT.bin);
  const starts = contigs.map((c) => c.start);
  const contigOf = (place) => { let c = starts.length - 1; while (starts[c] > place) c--; return c; };
  const home = sites.map((s) => contigs.find((c) => c.name === s.contig).start + s.pos);
  const seen = new Seen(seenBits);
  const other = new Uint32Array(bins.total ** 2);       // contacts between bins of different chromosomes, both ways
  const far = new Uint32Array(bins.total ** 2);         // and on one chromosome, far apart
  const reads = new Uint32Array(sites.length);          // distinct pairs with letters of each site
  const special = [];                                   // contacts with a listed site at either end
  const n = { placed: 0, copies: 0, onePiece: 0, near: 0, far: 0, other: 0, manyPieces: 0 };

  let pieces = [];
  let first = 0;
  const hit = (place, same, start) => {
    if (!first) first = 2 * (same ? place - start : place + start) + (same ? 1 : 2);
    const site = place >= text.length ? owner[place - text.length] : -1;
    const at = site < 0 ? place : home[site];
    let piece = null;
    for (const p of pieces) if (Math.abs(p.at - at) <= CONTACT.near) { piece = p; break; }
    if (!piece) pieces.push(piece = { at, words: 0, site: -1, inSite: 0 });
    piece.words++;
    if (site >= 0) { piece.site = site; piece.inSite++; } else piece.at = at;
  };
  const total = await eachPair(r1, r2, expectedPairs, (a, b) => {
    pieces = [];
    first = 0;
    index.find(a.buffer, a.from, a.to, (p, s, i) => hit(p, s, i - a.from));
    const one = first;
    first = 0;
    index.find(b.buffer, b.from, b.to, (p, s, i) => hit(p, s, i - b.from));
    pieces = pieces.filter((p) => p.words >= CONTACT.pieceWords);
    if (!pieces.length) return;
    n.placed++;
    if (!seen.first(Math.max(one, first) >>> 0, Math.min(one, first) >>> 0)) { n.copies++; return; }
    const siteOf = (p) => (p.inSite >= CONTACT.segmentWords ? p.site : -1);
    for (const s of new Set(pieces.map(siteOf))) if (s >= 0) reads[s]++;
    if (pieces.length === 1) { n.onePiece++; return; }
    if (pieces.length > 2) { n.manyPieces++; return; }
    const [x, y] = pieces.map((p) => { const c = contigOf(p.at); return { c, bin: bins.of(c, p.at - starts[c]), site: siteOf(p) }; });
    if (x.c === y.c && Math.abs(pieces[0].at - pieces[1].at) < CONTACT.far) { n.near++; return; }
    const map = x.c === y.c ? far : other;
    n[x.c === y.c ? 'far' : 'other']++;
    map[x.bin * bins.total + y.bin]++;
    if (x.bin !== y.bin) map[y.bin * bins.total + x.bin]++;
    if (x.site >= 0 || y.site >= 0) special.push([x.bin, x.site, y.bin, y.site]);
  });
  return { ...total, ...n, bins: bins.total, reads: [...reads], special, maps: { other: sparse(other, bins.total), far: sparse(far, bins.total) } };
}

/** Upper half of a symmetric map, row by row, without its empty tail. */
const sparse = (map, size) => Array.from({ length: size }, (_, i) => { const row = [...map.subarray(i * size + i, (i + 1) * size)]; while (row.at(-1) === 0) row.pop(); return row; });
export function dense(rows) {
  const size = rows.length;
  const map = new Float64Array(size ** 2);
  rows.forEach((row, i) => row.forEach((v, j) => { map[i * size + i + j] = v; map[(i + j) * size + i] = v; }));
  return map;
}
