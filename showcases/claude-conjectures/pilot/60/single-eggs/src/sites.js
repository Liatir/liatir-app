import { describe, countInGenome, stateAt } from '../../two-forms/src/sites.js';
import { RULES } from '../../two-forms/src/rules.js';
import { queryAt } from '../../two-forms/src/reads.js';
import { discover } from '../../other-lines/src/markers.js';
import { crossing, splitCopies, findSites } from '../../single-animals/src/place.js';
import { LIMITS } from './rules.js';

/** The usual letter of one chromosome copy at a position. */
function letterOf(some, pos) {
  const n = {};
  for (const m of some) {
    const at = pos >= m.rs && pos < m.re ? queryAt(m, pos) : null;
    if (at !== null) { const letter = String.fromCharCode(m.seq[at]); n[letter] = (n[letter] ?? 0) + 1; }
  }
  const [best] = Object.entries(n).sort((a, b) => b[1] - a[1]);
  return best && best[1] >= 5 && best[1] >= 0.9 * Object.values(n).reduce((a, b) => a + b, 0) ? best[0] : null;
}

/** Markers and sites of one stretch, with the exact words that name each form and each copy in short reads. */
export async function searchStretch({ all, region, typical, fasta }) {
  const { markers } = discover({ reads: all, region });
  const sites = (await findSites({ all, region, typical, fasta })).filter((s) => !s.reasons.length);
  for (const site of sites) {
    const some = crossing(all, site);
    const { copies } = splitCopies(some, site);
    // Copy A is written R and copy B is written L, the names that the word code expects.
    const observations = some.flatMap((read, i) => (copies[i] === 'A' || copies[i] === 'B' ? [{ read, copy: copies[i] === 'A' ? 'R' : 'L', state: stateAt(read, site) }] : []));
    site.words = describe(site, observations)?.words ?? null;
    const near = markers.filter((m) => m.pos > site.pos - 10000 && m.pos < site.end + 10000);
    site.letters = near.flatMap((m) => {
      const [A, B] = ['A', 'B'].map((copy) => letterOf(some.filter((_, i) => copies[i] === copy), m.pos));
      return A && B && A !== B ? [[m.pos, A, B]] : [];
    });
    delete site.rows;
  }
  return { markers, sites };
}

/** Keep words that name one place in the genome, and only the sites that still have enough of them. */
export async function keepReadable(sites, fasta) {
  const genome = await countInGenome(new Set(sites.flatMap((s) => (s.words ? Object.values(s.words).flat() : []))), fasta);
  for (const site of sites) {
    if (!site.words) { site.reasons.push('junctions not readable'); continue; }
    for (const role of Object.keys(site.words)) site.words[role] = site.words[role].filter((w) => genome.get(w) <= 1);
    if (['joined', 'left', 'right'].some((role) => site.words[role].length < RULES.minJunctionWords)) site.reasons.push('junction not unique');
    if (['R', 'L'].some((role) => site.words[role].length < RULES.minMarkerWords)) site.reasons.push('no markers beside the site');
  }
  return sites;
}
