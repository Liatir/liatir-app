import { cluster, countInGenome, repeatShare, stateAt } from '../../two-forms/src/sites.js';
import { queryAt } from '../../two-forms/src/reads.js';
import { wordsOf } from '../../two-forms/src/words.js';
import { RULES } from '../../two-forms/src/rules.js';
import { formOf } from '../../long-molecules/src/molecules.js';
import { median } from '../../other-lines/src/markers.js';
import { LIMITS } from './rules.js';

const LETTERS = ['A', 'C', 'G', 'T'];
const CODE = new Uint8Array(256).fill(4);
LETTERS.forEach((letter, i) => { CODE[letter.charCodeAt(0)] = i; });
const FAR = 50;
const round = (value, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * Reads whose two ends agree within a few letters are copies of one molecule. Letters that were not aligned count
 * towards the end, and the strand does not: copies made before sequencing are read from either side.
 */
export function molecules(reads) {
  for (const read of reads) { read.from = read.rs - read.qs; read.to = read.re + read.seq.length - read.qe; read.twins = []; }
  const out = [];
  const offsets = new Array(FAR + 1).fill(0);      // how far apart near-identical reads end: copies pile up at 0
  let first = 0;
  for (const read of reads.sort((a, b) => a.from - b.from)) {
    while (first < out.length && out[first].from < read.from - FAR) first++;
    let near = null;
    for (let i = first; i < out.length; i++) {
      const apart = Math.max(read.from - out[i].from, Math.abs(read.to - out[i].to));
      if (apart <= FAR && !(near?.apart <= apart)) near = { apart, molecule: out[i] };
    }
    if (near) offsets[near.apart]++;
    if (near?.apart <= LIMITS.ends) near.molecule.twins.push(read);
    else out.push(read);
  }
  return { molecules: out.sort((a, b) => a.rs - b.rs), offsets };
}

/** Molecules aligned past both sides of a site. */
export const crossing = (all, site) => all.filter((m) => m.rs <= site.pos - LIMITS.flank && m.re >= site.end + LIMITS.flank);
export const depthAt = (all, pos) => { let n = 0; for (const m of all) { if (m.rs > pos) break; if (m.re > pos) n++; } return n; };

/** Letters of a pile of molecules, position by position. */
function pile(some) {
  const from = Math.min(...some.map((m) => m.rs));
  const size = Math.max(...some.map((m) => m.re)) - from;
  const counts = LETTERS.map(() => new Uint16Array(size));
  for (const m of some) for (const { r, q, n } of m.blocks) for (let i = 0; i < n; i++) {
    const code = CODE[m.seq[q + i]];
    if (code < 4) counts[code][r + i - from]++;
  }
  return { from, size, counts };
}

/** Positions where two letters are common, away from the site itself. */
function twoLetters({ from, size, counts }, site, { least, share, depth, spacing }) {
  const found = [];
  let last = -Infinity;
  for (let p = 0; p < size; p++) {
    const pos = from + p;
    const total = counts[0][p] + counts[1][p] + counts[2][p] + counts[3][p];
    if (total < depth || pos - last < spacing || (pos >= site.pos - 20 && pos < site.end + 20)) continue;
    const [a, b] = [0, 1, 2, 3].sort((x, y) => counts[y][p] - counts[x][p]);
    const [first, second] = [counts[a][p], counts[b][p]];
    if (second < least || second < share * (first + second) || first + second < (1 - LIMITS.markerOther) * total) continue;
    found.push({ pos, a: LETTERS[a], b: LETTERS[b], n: total });
    last = pos;
  }
  return found;
}

/** What each molecule shows at each marker: 1 for letter a, -1 for letter b, 0 for neither. */
const shown = (some, markers) => some.map((m) => Int8Array.from(markers, ({ pos, a, b }) => {
  if (pos < m.rs || pos >= m.re) return 0;
  const at = queryAt(m, pos);
  if (at === null) return 0;
  return m.seq[at] === a.charCodeAt(0) ? 1 : m.seq[at] === b.charCodeAt(0) ? -1 : 0;
}));

/**
 * Tell the two chromosome copies apart from the molecules that cross one place. Start from one marker, let the molecules
 * vote on the others, and repeat until nothing moves. The start that explains the most markers wins.
 */
export function splitCopies(some, site) {
  const none = { markers: [], copies: some.map(() => 'few') };
  if (some.length < LIMITS.markerDepth) return none;
  const markers = twoLetters(pile(some), site, { least: LIMITS.markerDepth * LIMITS.markerLow, share: LIMITS.markerLow, depth: LIMITS.markerDepth, spacing: LIMITS.markerSpacing });
  const seen = shown(some, markers);
  let best = none;
  for (const seed of [...markers.keys()].sort((i, j) => markers[j].n - markers[i].n).slice(0, LIMITS.seeds)) {
    let side = seen.map((s) => s[seed]);
    let use;
    for (let turn = 0; turn < 10; turn++) {
      use = markers.map((_, m) => {
        let [sum, n] = [0, 0];
        seen.forEach((s, i) => { if (s[m] && side[i]) { sum += s[m] * side[i]; n++; } });
        return n >= LIMITS.markerDepth && Math.abs(sum) >= LIMITS.markerAgreement * n ? Math.sign(sum) : 0;
      });
      const next = seen.map((s) => Math.sign(use.reduce((t, u, m) => t + u * s[m], 0)));
      const same = next.every((v, i) => v === side[i]);
      side = next;
      if (same) break;
    }
    const kept = markers.flatMap((m, i) => (use[i] ? [{ pos: m.pos, A: use[i] > 0 ? m.a : m.b, B: use[i] > 0 ? m.b : m.a, i, use: use[i] }] : []));
    if (kept.length > best.markers.length) best = { markers: kept };
  }
  if (best.markers.length < LIMITS.minMarkers) return none;
  const call = (s, list) => {
    let [A, B] = [0, 0];
    for (const m of list) { const v = s[m.i] * m.use; if (v > 0) A++; else if (v < 0) B++; }
    return A + B < LIMITS.sideMarkers ? 'few' : A >= LIMITS.sideAgreement * (A + B) ? 'A' : B >= LIMITS.sideAgreement * (A + B) ? 'B' : 'mixed';
  };
  const [left, right] = [best.markers.filter((m) => m.pos < site.pos), best.markers.filter((m) => m.pos >= site.pos)];
  const copies = seen.map((s) => {
    const [l, r] = [call(s, left), call(s, right)];
    return l === r ? l : l === 'few' || r === 'few' ? 'few' : l === 'mixed' || r === 'mixed' ? 'mixed' : 'switch';
  });
  return { markers: best.markers.map(({ pos, A, B }) => ({ pos, A, B })), copies };
}

/**
 * Molecules of one copy that share at least two differences from the rest: a third version of the place. Reading errors that
 * return at the same letter meet by chance on a few molecules of a deep pile, so most molecules with one must have the other.
 */
export function thirdVersion(some, site) {
  if (some.length < LIMITS.minCopy) return null;
  const odd = twoLetters(pile(some), site, { least: LIMITS.thirdMolecules, share: LIMITS.thirdShare, depth: LIMITS.minCopy, spacing: 50 });
  const seen = shown(some, odd);
  const holders = odd.map((_, m) => some.flatMap((_, i) => (seen[i][m] === -1 ? [i] : [])));
  let most = 0;
  holders.forEach((one, i) => { for (const two of holders.slice(i + 1)) {
    const both = one.filter((x) => two.includes(x)).length;
    if (both >= LIMITS.thirdHolders * Math.max(one.length, two.length)) most = Math.max(most, both);
  } });
  return { differences: odd.length, molecules: most, found: most >= LIMITS.thirdMolecules };
}

/** One evenly spaced place: depth, copies and versions. It never looks at a segment. */
export function lookAt(all, pos) {
  const site = { pos, end: pos };
  const some = crossing(all, site);
  const { markers, copies } = splitCopies(some, site);
  const n = Object.fromEntries(['A', 'B', 'few', 'mixed', 'switch'].map((c) => [c, copies.filter((x) => x === c).length]));
  const third = ['A', 'B'].map((c) => thirdVersion(some.filter((_, i) => copies[i] === c), site)).filter(Boolean);
  return { pos, depth: depthAt(all, pos), crossing: some.length, copies: n, markers: markers.map((m) => [m.pos, m.A, m.B]),
    third: third.length ? { found: third.some((t) => t.found), differences: third.reduce((t, x) => t + x.differences, 0) } : null };
}

/** Do the molecules of the rarer form go on beside the segment as far as the others? Those of a false neighbor end close to it. */
export const equalReach = (rare, common, site) => rare.length > 0 && common.length > 0 && [(m) => site.pos - m.rs, (m) => m.re - site.end].every((reach) => {
  const [few, many] = [rare.map(reach), common.map(reach)];
  return Math.max(...few) >= LIMITS.reachFar && median(few) >= LIMITS.reachShare * median(many);
});

/** Differences that the molecules of the rarer form share and the others of the same copy lack. */
function linkedDifferences(rare, common, site) {
  const odd = twoLetters(pile([...rare, ...common]), site, { least: 3, share: 0, depth: LIMITS.minCopy, spacing: 1 });
  const [few, many] = [shown(rare, odd), shown(common, odd)];
  const share = (list, m, v) => { const known = list.filter((s) => s[m]); return known.length ? known.filter((s) => s[m] === v).length / known.length : 0; };
  return odd.filter((_, m) => [1, -1].some((v) => share(few, m, v) >= 0.75 && share(many, m, v) <= 0.05)).length;
}

/** Every molecule that crosses a site, with its chromosome copy and its form, and the count of each. */
export function readSite(all, site) {
  const words = wordsOf(site.segment, LIMITS.segmentWord);
  const some = crossing(all, site);
  const { markers, copies } = splitCopies(some, site);
  let [skipped, kept] = [0, 0];
  const rows = some.map((m, i) => {
    const forms = new Set([m, ...m.twins].map((x) => formOf(x, site, words)).filter((f) => f === '0' || f === '1'));
    // Copies of one molecule that disagree show that copying skipped the segment. They do not vote.
    if (forms.size === 2) skipped++;
    else if (m.twins.length && forms.has('1')) kept++;
    return { name: m.name, start: m.rs, end: m.re, twins: m.twins.length, copy: copies[i], form: forms.size === 2 ? 's' : formOf(m, site, words), m };
  });
  const tally = Object.fromEntries(['A', 'B'].map((copy) => {
    const of = (form) => rows.filter((r) => r.copy === copy && r.form === form).length;
    const [with_, without, other] = [of('1'), of('0'), of('x')];
    return [copy, { with: with_, without, n: with_ + without, other }];
  }));
  const reach = {};
  const linked = {};
  const on = (copies, form) => rows.filter((r) => copies.includes(r.copy) && r.form === form).map((r) => r.m);
  for (const copy of ['A', 'B']) {
    const [w, o] = [on(copy, '1'), on(copy, '0')];
    const [rare, common] = w.length <= o.length ? [w, o] : [o, w];
    reach[copy] = equalReach(rare, common, site);
    linked[copy] = rare.length >= RULES.minFormReads && common.length ? linkedDifferences(rare, common, site) : null;
  }
  return { markers: markers.length, crossing: some.length, skipped, kept, tally, reach, linked, rows: rows.map(({ m, ...r }) => r) };
}

/** The letters of a segment and of its surroundings, from the middle one of the molecules that carry it. */
function segmentOf(all, site) {
  const text = (m, from, to) => m.seq.latin1Slice(Math.max(0, from), Math.min(m.seq.length, to));
  const found = crossing(all, site).flatMap((m) => {
    const state = stateAt(m, site);
    if (!state || (site.type === 'I') !== (state.form === 'event') || state.form === 'other') return [];
    const [left, right] = site.type === 'I' ? [state.event.qs, state.event.qe] : [queryAt(m, site.pos), queryAt(m, site.end)];
    return left === null || right === null ? [] : [{ m, left, right }];
  }).sort((a, b) => (a.right - a.left) - (b.right - b.left));
  if (!found.length) return null;
  const { m, left, right } = found[found.length >> 1];
  return { segment: text(m, left, right), beside: `${text(m, left - 1000, left)}N${text(m, right, right + 1000)}` };
}

const share = (part, total) => (total ? part / total : 0);
const rarest = (t) => Math.min(t.with, t.without);

/**
 * Sites of one stretch of the animal that finds them. A candidate has both forms on one chromosome copy, a control has
 * one form on each. `typical` is the usual depth of the animal.
 */
export async function findSites({ all, region, typical, fasta }) {
  const found = [];
  for (const site of cluster(all, region)) {
    const letters = segmentOf(all, site);
    if (!letters) continue;
    Object.assign(site, { contig: region.contig, segment: letters.segment });
    const { rows, ...seen } = readSite(all, site);
    const { A, B } = seen.tally;
    const deep = [A, B].filter((t) => t.n >= LIMITS.minCopy);
    const mixed = deep.filter((t) => rarest(t) >= LIMITS.minFormReads && share(rarest(t), t.n) >= LIMITS.minFormShare);
    const fixed = (t, form) => share(t[form], t.n) >= LIMITS.fixedShare;
    let kind = null;
    if (mixed.length) kind = 'candidate';
    else if (deep.length === 2 && ((fixed(A, 'with') && fixed(B, 'without')) || (fixed(A, 'without') && fixed(B, 'with')))) kind = 'control';
    if (!kind) continue;
    const reasons = [];
    if ([A, B].some((t) => share(t.other, t.n + t.other) > LIMITS.maxOther)) reasons.push('other rearrangements');
    site.depth = [site.pos - LIMITS.flank, site.end + LIMITS.flank].map((p) => round(depthAt(all, p) / typical, 2));
    if (site.depth.some((d) => d < LIMITS.depthLow || d > LIMITS.depthHigh)) reasons.push('unusual depth');
    site.repeatShare = round(repeatShare(letters.segment, letters.beside));
    if (site.repeatShare > LIMITS.tandemShare) reasons.push('repeat-length change');
    // The copy that makes it a candidate, or the deeper of two, is the one whose molecules must reach equally far.
    const copy = mixed.length ? (mixed.sort((x, y) => y.n - x.n)[0] === A ? 'A' : 'B') : null;
    if (copy && !seen.reach[copy]) reasons.push('unequal reach');
    // Letters of their own beside the segment: the molecules come from a third version of the place, not from this copy.
    if (copy && Math.max(seen.linked.A ?? 0, seen.linked.B ?? 0) > LIMITS.maxLinked) reasons.push('another version of the place');
    // A segment that copying nearly always skips would leave the same rare form in every animal.
    if (copy && share(seen.skipped, seen.skipped + seen.kept) > LIMITS.maxSkipped) reasons.push('lost by copying');
    found.push({ ...site, kind, copy, share: copy ? round(share(rarest(seen.tally[copy]), seen.tally[copy].n), 4) : null, pooled: share(A.with + B.with, A.n + B.n), ...seen, rows, reasons });
  }
  // A segment whose words also lie elsewhere in the genome could come from there.
  const wordsIn = found.map((s) => [...wordsOf(s.segment, RULES.k)]);
  const genome = await countInGenome(new Set(wordsIn.flat()), fasta);
  found.forEach((site, i) => {
    const here = site.type === 'D' ? 1 : 0;        // the assembled genome holds the segment once, at the site itself
    site.elsewhere = round(share(wordsIn[i].filter((w) => genome.get(w) > here).length, wordsIn[i].length));
    if (!wordsIn[i].length || site.elsewhere > LIMITS.maxElsewhere) site.reasons.push('segment found elsewhere');
    // Copying DNA can skip a segment but cannot invent one: the main count needs the rarer form to carry it, on both copies.
    if (site.kind === 'candidate' && Object.values(site.tally).some((t) => t.n && share(t.with, t.n) > LIMITS.maxRare)) site.reasons.push('segment not the rarer form');
  });
  return found;
}
