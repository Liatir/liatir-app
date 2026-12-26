import { both, forms } from '../../two-forms/src/verdict.js';
import { median } from '../../other-lines/src/markers.js';
import { LIMITS, DECISION } from './rules.js';

const count = (rows, test) => rows.filter(test).length;
const share = (n, total) => (total ? n / total : 0);
const total = (rows, value) => rows.reduce((n, r) => n + value(r), 0);
const add = (a, b) => Object.fromEntries(Object.keys(a).map((key) => [key, typeof a[key] === 'object' ? add(a[key], b[key]) : a[key] + b[key]]));
const amounts = ({ joined, left, right, retained, conflict, beside, copies }) => ({ joined, left, right, retained, conflict, beside, copies });
export const addUp = (list) => list.map(amounts).reduce(add);

/** Sites whose two forms are also in the short reads of the founding culture, with the segment still the rarer form. */
export function confirm({ sites, ancestor }) {
  return sites.map((site, i) => ({ ...site, founding: ancestor[i] })).filter(({ kind, founding }) => {
    const f = forms(founding);
    return both(founding, false) && (kind === 'control' ? true : share(f.withSegment, f.total) <= LIMITS.maxRare);
  });
}

/** Which copy of a site a line has lost, from the letters it kept there: R, L or null. */
export function lostCopy(site, stretch) {
  const windowOf = (pos) => Math.floor(pos / DECISION.window);
  if (!stretch || !stretch.lost[windowOf(site.pos - DECISION.edge)] || !stretch.lost[windowOf(site.end + DECISION.edge)]) return null;
  const kept = new Map(stretch.markers.map((m) => [m.pos, String.fromCharCode(m.kept)]));
  let [R, L] = [0, 0];
  for (const [pos, A, B] of site.letters) { if (kept.get(pos) === A) R++; else if (kept.get(pos) === B) L++; }
  return R + L >= 2 && Math.max(R, L) >= 0.9 * (R + L) ? (R > L ? 'L' : 'R') : null;
}

/** Fragments that carry the segment beside a marker of one copy. A segment has two ends, and a fragment shows one. */
const carriers = (c, copy) => c.copies.retained[copy];

/** First question: in a stretch where a line lost one copy, do fragments with the segment ever show that copy? `read` picks places that an earlier test read. */
export function oneGenome({ lines, read = false, minLines = DECISION.lostLines }) {
  const rows = lines.map(({ line, sites }) => {
    const mine = sites.filter((s) => s.kind === 'candidate' && s.lost && s.read === read);
    const other = (copy) => (copy === 'R' ? 'L' : 'R');
    const seen = { lost: total(mine, (s) => carriers(s.now, s.lost)), kept: total(mine, (s) => carriers(s.now, other(s.lost))) };
    // Two inherited genomes: the one with the segments keeps both copies, in the proportion of the founding culture.
    const predicted = total(mine, (s) => (carriers(s.now, 'R') + carriers(s.now, 'L')) * share(carriers(s.founding, s.lost), carriers(s.founding, 'R') + carriers(s.founding, 'L')));
    return { line, sites: mine.length, ...seen, predicted, counts: predicted >= DECISION.predictedLost };
  });
  const counted = rows.filter((r) => r.counts);
  const ratio = share(total(counted, (r) => r.lost), total(counted, (r) => r.predicted));
  let verdict = 'unresolved: mixed result';
  if (counted.length < minLines) verdict = 'unresolved: too few lines';
  else if (ratio <= DECISION.oneGenome && count(counted, (r) => share(r.lost, r.predicted) <= DECISION.oneGenome) >= DECISION.lineShare * counted.length) verdict = 'one genome: fragments with the segments have lost the same copy';
  else if (ratio >= DECISION.twoGenomes) verdict = 'two genomes: fragments with the segments keep the copy that the line lost';
  return { verdict, ratio, lines: rows };
}

/** One site of one line beside the founding culture. Depth decides whether it counts. */
export function compare(site) {
  const [then, now] = [forms(site.founding), forms(site.now)];
  const [before, after] = [share(then.withSegment, then.total), share(now.withSegment, now.total)];
  const expected = now.total * before;
  const ratio = share(after, before);
  const call = expected < DECISION.expectedMinor ? 'does not count'
    : ratio <= DECISION.gone || after >= DECISION.fixed ? 'settled'
    : ratio >= 1 / DECISION.near && ratio <= DECISION.near ? 'same share' : 'between';
  return { before, after, ratio, total: now.total, call };
}

const ranks = (values) => { const order = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const out = []; order.forEach(([v], i) => { let j = i; while (j > 0 && order[j - 1][0] === v) j--; let k = i; while (k + 1 < order.length && order[k + 1][0] === v) k++; out[order[i][1]] = (j + k) / 2; }); return out; };
/** Rank correlation: do the sites that are common in the founding culture stay the common ones? */
export function rankCorrelation(x, y) {
  const [a, b] = [ranks(x), ranks(y)];
  const mean = (a.length - 1) / 2;
  const cross = a.reduce((n, v, i) => n + (v - mean) * (b[i] - mean), 0);
  const size = (v) => Math.sqrt(v.reduce((n, z) => n + (z - mean) ** 2, 0));
  return a.length > 2 && size(a) && size(b) ? cross / size(a) / size(b) : null;
}

/** Second question: is the share of each form in a line the one of the founding culture, or has it settled at none or all? `read` as above. */
export function sameShare({ lines, read = false, minLines = DECISION.shareLines }) {
  const rows = lines.map(({ line, sites }) => {
    const all = sites.filter((s) => s.kind === 'candidate' && s.read === read).map(compare);
    const mine = all.filter((c) => c.call !== 'does not count');
    const n = Object.fromEntries(['same share', 'settled', 'between'].map((call) => [call, count(mine, (c) => c.call === call)]));
    const result = mine.length < DECISION.lineSites ? 'too few sites' : share(n['same share'], mine.length) >= DECISION.siteShare ? 'same share'
      : share(n.settled, mine.length) >= DECISION.siteShare ? 'settled' : 'mixed';
    return { line, counted: mine.length, ...n, result, medianRatio: median(mine.map((c) => c.ratio)), correlation: rankCorrelation(mine.map((c) => c.before), mine.map((c) => c.after)) };
  });
  const counted = rows.filter((r) => r.result !== 'too few sites');
  const showing = (result) => count(counted, (r) => r.result === result) >= DECISION.lineShare * counted.length;
  let verdict = 'unresolved: mixed result';
  if (counted.length < minLines) verdict = 'unresolved: too few lines';
  else if (showing('same share')) verdict = 'the lines keep the share of the founding culture';
  else if (showing('settled')) verdict = 'the lines settled on one form, as ordinary inheritance predicts';
  return { verdict, lines: rows };
}

