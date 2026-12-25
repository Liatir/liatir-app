import { RULES } from '../../two-forms/src/rules.js';
import { both, forms, onRetainedCopy } from '../../two-forms/src/verdict.js';
import { stratifiedP } from '../../other-lines/src/decide.js';
import { LIMITS } from './rules.js';

const share = (n, total) => (total ? n / total : 0);
const count = (rows, test) => rows.filter(test).length;
const add = (a, b) => Object.fromEntries(Object.keys(a).map((key) => [key, typeof a[key] === 'object' ? add(a[key], b[key]) : a[key] + b[key]]));
const amounts = ({ joined, left, right, retained, conflict, copies }) => ({ joined, left, right, retained, conflict, copies });

/** Loci whose two forms are also in the founding clone, as in the earlier tests. The test stops when too few remain. */
export function confirm({ loci, ancestor, minLines = LIMITS.minLines, minCandidates = LIMITS.minCandidates }) {
  const confirmed = loci.map((s, i) => ({ ...s, ancestor: ancestor[i] }))
    .filter((s) => both(s.ancestor, false) && (s.kind === 'control' || onRetainedCopy(s.ancestor)));
  const primary = confirmed.filter((s) => s.group === 'primary');
  const lines = [...new Set(primary.map((s) => s.line))].filter((line) => {
    const mine = primary.filter((s) => s.line === line);
    return count(mine, (s) => s.kind === 'candidate') >= LIMITS.lineCandidates && count(mine, (s) => s.kind === 'control') >= LIMITS.lineControls;
  });
  const candidates = count(primary, (s) => s.kind === 'candidate');
  const problems = [];
  if (lines.length < minLines) problems.push(`${lines.length} lines with enough confirmed loci, ${minLines} needed`);
  if (candidates < minCandidates) problems.push(`${candidates} confirmed candidates, ${minCandidates} needed`);
  return { confirmed, lines, candidates, controls: count(primary, (s) => s.kind === 'control'), verdict: problems.length ? 'stop' : 'continue', problems };
}

/** Fragments beside markers of the kept copy that show the clone's rarer form. Both ends of a segment are averaged. */
function besideKept(c, rarer) {
  const seen = { joined: c.copies.joined.R, retained: c.copies.retained.R / 2 };
  return { rare: seen[rarer], total: seen.joined + seen.retained };
}

function tally(all) {
  const rows = all.filter((r) => r.measurable);
  const candidates = rows.filter((r) => r.kind === 'candidate');
  const controls = rows.filter((r) => r.kind === 'control');
  const sum = (key) => candidates.reduce((n, r) => n + r.beside[key], 0);
  return { confirmedCandidates: count(all, (r) => r.kind === 'candidate'), measurable: candidates.length, persisting: count(candidates, (r) => r.persists),
    confirmedControls: count(all, (r) => r.kind === 'control'), controls: controls.length, controlPersisting: count(controls, (r) => r.persists),
    // Reported, never decides: the rarer form on the kept copy, and what the founding clone's share there predicts.
    rarerSeen: sum('seen'), rarerExpected: sum('expected') };
}

function lineResult(t) {
  if (t.measurable < LIMITS.lineCandidates || t.controls < LIMITS.lineControls) return 'too few measurable loci';
  if (share(t.controlPersisting, t.controls) > RULES.controlMax) return 'controls failed';
  if (share(t.persisting, t.measurable) >= RULES.supportShare) return 'both forms persist';
  if (share(t.persisting, t.measurable) <= RULES.againstShare) return 'second form disappears';
  return 'mixed';
}

/** The decision, from the added counts of every library of a line that has a single copy at each locus. */
export function decide({ confirmed, events, counts, minLines = LIMITS.minLines, minCandidates = LIMITS.minCandidates, lineShare = LIMITS.lineShare }) {
  const used = Object.fromEntries(events.map((e) => [e.id, e.used]));
  const rows = confirmed.map((site) => {
    const libraries = Object.fromEntries(used[site.event].map((label) => {
      const found = counts[label].find((x) => x.name === site.name);
      if (!found) throw new Error(`No count of ${site.name} in ${label}`);
      return [label, found];
    }));
    const line = Object.values(libraries).map(amounts).reduce(add);
    const { total } = forms(line);
    const discoveryMinor = Math.min(site.R.with, site.R.without) / site.R.n;
    // Depth alone decides whether a locus counts, so that seeing a form never makes it count.
    const measurable = site.kind === 'candidate' ? total * discoveryMinor >= LIMITS.expectedMinor : total >= LIMITS.controlTotal;
    const persists = both(line, site.kind === 'candidate', LIMITS.form);
    const rarer = besideKept(site.ancestor, 'joined').rare < besideKept(site.ancestor, 'retained').rare ? 'joined' : 'retained';
    const [clone, now] = [besideKept(site.ancestor, rarer), besideKept(line, rarer)];
    return { name: site.name, event: site.event, line: site.line, group: site.group, kind: site.kind, contig: site.contig, pos: site.pos, end: site.end, length: site.len,
      discoveryMinor, measurable, persists, call: !measurable ? 'too shallow' : persists ? 'both forms' : 'one form',
      beside: { seen: now.rare, expected: now.total * share(clone.rare, clone.total) }, sum: line, counts: libraries };
  });
  const perEvent = events.map((e) => ({ event: e.id, line: e.line, group: e.group, libraries: e.used, ...tally(rows.filter((r) => r.event === e.id)) }));
  const primary = rows.filter((r) => r.group === 'primary');
  const lines = [...new Set(events.filter((e) => e.group === 'primary').map((e) => e.line))].map((line) => {
    const t = tally(primary.filter((r) => r.line === line));
    return { line, ...t, result: lineResult(t) };
  });
  const chance = (without) => stratifiedP(perEvent.filter((e) => e.group === 'primary' && e.line !== without)
    .map((e) => ({ a: e.persisting, n: e.measurable, c: e.controlPersisting, m: e.controls })));
  const informative = lines.filter((l) => l.result !== 'too few measurable loci');
  const largest = [...informative].sort((a, b) => b.measurable - a.measurable)[0]?.line ?? null;
  const [p, pWithoutLargest] = [chance(null), chance(largest)];
  const measurable = informative.reduce((n, l) => n + l.measurable, 0);
  const showing = (result) => count(informative, (l) => l.result === result);
  const agree = (result) => showing(result) >= lineShare * informative.length;
  let verdict = 'unresolved: mixed result';
  if (informative.length < minLines) verdict = 'unresolved: too few measurable lines';
  else if (measurable < minCandidates) verdict = 'unresolved: too few measurable candidates';
  else if (agree('both forms persist') && p < RULES.alpha && pWithoutLargest < RULES.alpha) verdict = 'both forms persist on a single chromosome copy';
  else if (agree('second form disappears')) verdict = 'the second form disappears, as ordinary inheritance predicts';
  return { verdict, primary: tally(primary), stratifiedP: p, largest, pWithoutLargest, informativeLines: informative.length, measurable,
    persistingLines: showing('both forms persist'), lines, events: perEvent, rows };
}
