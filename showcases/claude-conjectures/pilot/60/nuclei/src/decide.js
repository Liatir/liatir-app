import { dense } from './contacts.js';
import { DECISION } from './rules.js';

/** Chance of at least n events when `mean` are expected. */
export function tail(n, mean) {
  let [term, below] = [Math.exp(-mean), 0];
  for (let i = 0; i < n; i++) { below += term; term *= mean / (i + 1); }
  if (below < 0.999999) return Math.max(0, 1 - below);
  let sum = 0;
  for (let i = n; term > sum * 1e-17; i++) { sum += term; term *= mean / (i + 1); }
  return sum;
}
const solve = (low, high, over) => { for (let i = 0; i < 100; i++) { const mid = (low + high) / 2; if (over(mid)) high = mid; else low = mid; } return (low + high) / 2; };
/** Exact 95% limits of the mean behind a count. */
export const limits = (n) => [n ? solve(0, n, (m) => tail(n, m) > 0.025) : 0, solve(n, 3 * n + 20, (m) => 1 - tail(n + 1, m) < 0.025)];

const sum = (list, value) => list.reduce((n, x) => n + value(x), 0);
const endsOf = ({ sites, special }, map, size, use = () => {}) => {
  const ends = sites.map(() => 0);
  for (const [a, i, b, j] of special) {
    if (!map[a * size + b]) continue;             // the contact belongs to the other map
    if (i >= 0) { ends[i]++; use(i, b); }
    if (j >= 0) { ends[j]++; use(j, a); }
  }
  return ends;
};
const totalsOf = (map, size) => Array.from({ length: size }, (_, b) => { let n = 0; for (let i = 0; i < size; i++) n += map[b * size + i]; return n; });

/**
 * Second homes. The letters of some sites touch one region of another chromosome far more often than their place does, because
 * they also lie there. Those contacts say nothing about nuclei and are ignored. A site with many of them is left out.
 */
export function clean(library) {
  const { sites, special, maps } = library;
  const map = dense(maps.other);
  const size = maps.other.length;
  const total = totalsOf(map, size);
  const partners = sites.map(() => new Map());
  const ends = endsOf(library, map, size, (i, bin) => partners[i].set(bin, (partners[i].get(bin) ?? 0) + 1));
  const home = sites.map((s, i) => new Map([...partners[i]].filter(([bin, n]) => n > 2 && tail(n, (ends[i] * map[s.bin * size + bin]) / total[s.bin]) < DECISION.secondHome)));
  const out = sites.map((_, i) => sum([...home[i].values()], (n) => n) > DECISION.maxSecond * ends[i]);
  const keep = (i, bin) => (i < 0 || out[i] || home[i].has(bin) ? -1 : i);
  const left = (kind) => sites.filter((s, i) => s.kind === kind && out[i]).length;
  return { ...library, secondHomes: { segment: left('segment'), ordinary: left('ordinary') }, sites: sites.map((s, i) => (out[i] ? { ...s, kind: 'second home' } : s)),
    special: special.map(([a, i, b, j]) => (map[a * size + b] ? [a, keep(i, b), b, keep(j, a)] : [a, i < 0 || out[i] ? -1 : i, b, j < 0 || out[j] ? -1 : j])) };
}

/**
 * Do two groups of sites meet more often than their places do? At a contact of two bins, each end falls in a site as often
 * as in all contacts of its bin. If the nuclei that hold one site are no other than those that hold the next, both ends
 * fall in sites by chance alone. A pair of sites counts once, however many contacts it has.
 */
export function meetings({ rows, special, sites, similar, one, two }) {
  const map = dense(rows);
  const size = rows.length;
  const total = totalsOf(map, size);
  const ends = endsOf({ sites, special }, map, size);
  const met = new Set();
  const alike = new Set(similar);
  const key = (i, j) => (i < j ? `${i} ${j}` : `${j} ${i}`);
  const wanted = (i, j) => i !== j && !alike.has(key(i, j)) && ((sites[i].kind === one && sites[j].kind === two) || (sites[i].kind === two && sites[j].kind === one));
  for (const [a, i, b, j] of special) if (map[a * size + b] && i >= 0 && j >= 0 && wanted(i, j)) met.add(key(i, j));
  let expected = 0;
  const means = [];
  for (let i = 0; i < sites.length; i++) for (let j = i + 1; j < sites.length; j++) {
    if (!wanted(i, j) || !ends[i] || !ends[j]) continue;
    const [a, b] = [sites[i].bin, sites[j].bin];
    const mean = (map[a * size + b] * ends[i] * ends[j]) / total[a] / total[b];
    if (mean) { expected += 1 - Math.exp(-mean); means.push(mean); }
  }
  return { met: met.size, expected, pairs: [...met], means };
}

const median = (values) => [...values].sort((a, b) => a - b)[values.length >> 1];

/** The share of nuclei that hold a segment, from this library alone: ordinary insertions show how often one copy of a stretch is read. */
export function heldBy({ sites, reads }) {
  const density = (kind) => { const mine = sites.flatMap((s, i) => (s.kind === kind && s.words ? [{ words: s.words, reads: reads[i] }] : [])); return sum(mine, (m) => m.reads) / sum(mine, (m) => m.words + LENGTH); };
  return Math.min(1, 0.5 * DECISION.copies * density('segment') / density('ordinary'));
}
// A read of 68 letters shows a segment from any of 41 more starts than the segment has words: 44 words a read, less the 3 that must fit.
const LENGTH = 41;

const compare = ({ met, means, expected }, held) => {
  const together = sum(means, (m) => 1 - Math.exp(-m / held));
  const amount = (n) => (n - expected) / (together - expected);
  const range = limits(met);
  return { met, expected, together, p: tail(met, expected), ratio: met / expected, ratioLimits: range.map((n) => n / expected), amount: amount(met), amountLimits: range.map(amount) };
};

/** What the contacts would show if all segments sat in the same nuclei, foreseen from a count that never looked at them. */
export function foresee({ library: all, listed }) {
  const library = clean(all);
  const { sites, reads, maps } = library;
  const map = dense(maps.other);
  const size = maps.other.length;
  const total = totalsOf(map, size);
  const ends = endsOf(library, map, size);
  // How often a letter of an ordinary insertion ends a contact, against the other letters of its bin
  const ordinary = sites.flatMap((s, i) => (s.kind === 'ordinary' ? [{ ends: ends[i], rate: (s.words + LENGTH) * total[s.bin] }] : []));
  const rate = sum(ordinary, (o) => o.ends) / sum(ordinary, (o) => o.rate);
  const segments = sites.flatMap((s, i) => (s.kind === 'segment' ? [{ bin: s.bin, part: rate * (listed[i] + LENGTH) * 2 * s.share }] : []));
  let expected = 0;
  segments.forEach((x, i) => { for (const y of segments.slice(i + 1)) expected += map[x.bin * size + y.bin] * x.part * y.part; });
  const held = Math.min(1, DECISION.copies * median(sites.filter((s) => s.kind === 'segment').map((s) => s.share)));
  const { met, expected: chance } = meetings({ ...library, rows: maps.other, one: 'ordinary', two: 'ordinary' });
  return { segments: segments.length, secondHomes: library.secondHomes.ordinary, ordinary: ordinary.length, ordinaryReads: sum(sites.map((s, i) => (s.kind === 'ordinary' ? reads[i] : 0)), (n) => n), contacts: library.other,
    held, expected, together: expected / held, control: { met, expected: chance, ratioLimits: limits(met).map((n) => n / chance) } };
}

/** The verdict of one library. */
export function decide(all) {
  const library = clean(all);
  const { sites, special, similar, maps, secondHomes } = library;
  const held = heldBy(library);
  const table = {};
  for (const [name, rows] of Object.entries(maps)) for (const [one, two] of [['segment', 'segment'], ['segment', 'ordinary'], ['ordinary', 'ordinary']]) {
    (table[name] ??= {})[`${one}-${two}`] = compare(meetings({ rows, special, sites, similar, one, two }), held);
  }
  const { 'segment-segment': main, ...controls } = table.other;
  const { ratioLimits: [low, high], expected } = controls['ordinary-ordinary'];
  let verdict = 'unresolved: between the two';
  if (!(main.together >= DECISION.minTogether && expected >= DECISION.minOrdinary)) verdict = 'unresolved: too few contacts';
  else if (high < DECISION.controlLow || low > DECISION.controlHigh) verdict = 'unresolved: ordinary insertions do not meet as often as their places';
  else if (main.p < DECISION.alpha && main.amount >= DECISION.together && main.amountLimits[0] >= DECISION.togetherLow) verdict = 'the segments sit in the same few nuclei';
  else if (main.amountLimits[1] <= DECISION.apartHigh) verdict = 'the segments do not share their nuclei';
  else if (main.p < DECISION.alpha) verdict = 'the segments share their nuclei in part';
  return { verdict, held, secondHomes, ...table };
}

/** Every meeting of two segments on different chromosomes. `near` counts the contacts of one with half a million letters around the other: more than one would hint at a shared neighborhood in the genome instead of a shared nucleus. */
export function listMeetings(all) {
  const library = clean(all);
  const { sites, special, maps } = library;
  const map = dense(maps.other);
  const size = maps.other.length;
  const partners = sites.map(() => []);
  const ends = endsOf(library, map, size, (i, bin) => partners[i].push(bin));
  const near = (i, j) => partners[i].filter((bin) => Math.abs(bin - sites[j].bin) <= 5).length;
  const show = (i, j) => ({ contig: sites[i].contig, pos: sites[i].pos, len: sites[i].len, share: sites[i].share, ends: ends[i], near: near(i, j) });
  return meetings({ ...library, rows: maps.other, one: 'segment', two: 'segment' }).pairs.map((key) => {
    const [i, j] = key.split(' ').map(Number);
    return { contacts: special.filter(([, x, , y]) => (x === i && y === j) || (x === j && y === i)).length, one: show(i, j), two: show(j, i) };
  });
}

/** The same count for parts of the list: the rarer and the commoner half, segments under 1,000 letters, those that meet once, and all of them before second homes are taken out. */
export function splitMeetings(all) {
  const library = clean(all);
  const middle = median(library.sites.filter((s) => s.kind === 'segment').map((s) => s.share));
  const used = library.sites.map(() => 0);
  for (const key of meetings({ ...library, rows: library.maps.other, one: 'segment', two: 'segment' }).pairs) for (const i of key.split(' ')) used[i]++;
  const count = (from, name, one, two = one) => {
    const { met, expected } = meetings({ ...from, rows: from.maps.other, sites: from.sites.map((s, i) => (s.kind === 'segment' ? { ...s, kind: name(s, i) } : s)), one, two });
    return { met, expected, p: tail(met, expected) };
  };
  const half = (s) => (s.share < middle ? 'rarer' : 'commoner');
  return { middle, 'rarer-rarer': count(library, half, 'rarer'), 'rarer-commoner': count(library, half, 'rarer', 'commoner'), 'commoner-commoner': count(library, half, 'commoner'),
    'under 1,000 letters': count(library, (s) => (s.len < 1000 ? 'short' : 'long'), 'short'), 'segments that meet at most once': count(library, (_, i) => (used[i] < 2 ? 'once' : 'often'), 'once'),
    'with second homes': count(all, () => 'segment', 'segment') };
}
