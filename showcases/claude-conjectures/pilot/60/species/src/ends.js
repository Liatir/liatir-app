import { reverse } from './letters.js';
import { ENDS } from './rules.js';

const { outside, inside } = ENDS;
const WIDTH = outside + inside;

/**
 * Every way to cut the same letters. When a segment starts with the letters that follow it, the two cuts can move together
 * without changing either form, so the exact cut is not known. Each way gives its two ends, both read from outside inwards.
 */
export function cutsOf({ left, segment, right }) {
  const all = left + segment + right;
  const cuts = [];
  const size = segment.length;
  const at = left.length;
  const add = (from) => { if (from >= outside && from + size + outside <= all.length && size >= inside) cuts.push([all.slice(from - outside, from + inside), reverse(all.slice(from + size - inside, from + size + outside))]); };
  add(at);
  for (let d = 1; d <= size && all[at + d - 1] === all[at + size + d - 1]; d++) add(at + d);
  for (let d = 1; d <= at && all[at - d] === all[at + size - d]; d++) add(at - d);
  return cuts;
}

const scoreOf = (table, end) => { let s = 0; for (let i = 0; i < WIDTH; i++) s += table[i][end[i]] ?? 0; return s; };
/** The best cut of a site, and how well its two ends fit the pattern. */
export const bestCut = (table, cuts) => cuts.map((ends) => ({ ends, score: scoreOf(table, ends[0]) + scoreOf(table, ends[1]) })).reduce((a, b) => (b.score > a.score ? b : a));

/** Letters that the ends of the segments prefer, position by position, against all their letters. Cuts and pattern settle together. */
export function learn(sites) {
  let chosen = sites.map((cuts) => cuts[0]);
  let table;
  for (let round = 0; round <= ENDS.rounds; round++) {
    const ends = chosen.flat();
    const all = { A: 0, C: 0, G: 0, T: 0 };
    for (const end of ends) for (const letter of end) if (letter in all) all[letter]++;
    const sum = all.A + all.C + all.G + all.T;
    table = Array.from({ length: WIDTH }, (_, i) => {
      const n = { A: 0, C: 0, G: 0, T: 0 };
      for (const end of ends) if (end[i] in n) n[end[i]]++;
      return Object.fromEntries(Object.keys(n).map((l) => [l, Math.log2((n[l] + ENDS.pseudo) / (ends.length + 4 * ENDS.pseudo) / (all[l] / sum))]));
    });
    if (round < ENDS.rounds) chosen = sites.map((cuts) => bestCut(table, cuts).ends);
  }
  return table;
}

/** How often a segment scores higher than an ordinary insertion: 0.5 is chance. With the chance of so high a value (normal approximation). */
export function beats(segments, ordinary) {
  const all = [...segments.map((v) => [v, 1]), ...ordinary.map((v) => [v, 0])].sort((a, b) => a[0] - b[0]);
  let ranks = 0;
  for (let i = 0; i < all.length;) {
    let j = i;
    while (j < all.length && all[j][0] === all[i][0]) j++;
    for (let k = i; k < j; k++) if (all[k][1]) ranks += (i + j + 1) / 2;
    i = j;
  }
  const [n, m] = [segments.length, ordinary.length];
  const wins = (ranks - (n * (n + 1)) / 2) / (n * m);
  const z = (wins - 0.5) / Math.sqrt((n + m + 1) / (12 * n * m));
  return { segments: n, ordinary: m, wins, p: upper(z) };
}
/** Chance of a normal value above z. */
function upper(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.5 * x);
  const c = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
  const half = 0.5 * t * Math.exp(-x * x + c.reduceRight((s, v) => v + t * s, 0));
  return z > 0 ? half : 1 - half;
}

/** The verdict on one wild animal. */
export const judgeEnds = ({ segments, ordinary, wins, p }) => (Math.min(segments, ordinary) < ENDS.minSites ? 'too few'
  : wins >= ENDS.clear && p < ENDS.alpha ? 'the same pattern' : wins <= ENDS.none ? 'no such pattern' : 'unclear');
