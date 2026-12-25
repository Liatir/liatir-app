import { RULES, AREAS } from './rules.js';
import { both, forms, onRetainedCopy } from '../../two-forms/src/verdict.js';

const share = (n, total) => (total ? n / total : 0);
const count = (rows, test) => rows.filter(test).length;

/** Loci whose two forms are also in the founding clone; candidates need both on the copy the line kept. */
export function confirm({ loci, ancestor, minLines = AREAS.minLines }) {
  const confirmed = loci.map((s, i) => ({ ...s, ancestor: ancestor[i] }))
    .filter((s) => both(s.ancestor, false) && (s.kind === 'control' || onRetainedCopy(s.ancestor)));
  const lines = [...new Set(confirmed.filter((s) => s.group === 'primary').map((s) => s.line))].filter((line) => {
    const mine = confirmed.filter((s) => s.group === 'primary' && s.line === line);
    return count(mine, (s) => s.kind === 'candidate') >= AREAS.lineCandidates && count(mine, (s) => s.kind === 'control') >= AREAS.lineControls;
  });
  const problems = lines.length < minLines ? [`${lines.length} lines with enough confirmed loci, ${minLines} needed`] : [];
  return { confirmed, lines, candidates: count(confirmed, (s) => s.kind === 'candidate'), controls: count(confirmed, (s) => s.kind === 'control'),
    verdict: problems.length ? 'stop' : 'continue', problems };
}

/**
 * One-sided exact test over strata: with the persisting total of each stratum fixed, the chance that
 * candidates hold at least this many of them if candidates and controls were alike.
 */
export function stratifiedP(strata) {
  const logFactorial = [0];
  const lf = (n) => { while (logFactorial.length <= n) logFactorial.push(logFactorial.at(-1) + Math.log(logFactorial.length)); return logFactorial[n]; };
  const choose = (n, k) => lf(n) - lf(k) - lf(n - k);
  let total = [1];
  let observed = 0;
  for (const { a, n, c, m } of strata) {       // a of n candidates and c of m controls persist
    const k = a + c;
    const pmf = Array.from({ length: Math.min(n, k) + 1 }, (_, x) => (k - x > m ? 0 : Math.exp(choose(n, x) + choose(m, k - x) - choose(n + m, k))));
    const next = new Array(total.length + pmf.length - 1).fill(0);
    total.forEach((p, i) => pmf.forEach((q, j) => { next[i + j] += p * q; }));
    total = next;
    observed += a;
  }
  return Math.min(1, total.slice(observed).reduce((sum, p) => sum + p, 0));
}

function tally(rows) {
  const candidates = rows.filter((r) => r.kind === 'candidate');
  const measurable = candidates.filter((r) => r.call !== 'unresolved');
  const controls = rows.filter((r) => r.kind === 'control');
  return { candidates: candidates.length, measurable: measurable.length, persisting: count(measurable, (r) => r.persists),
    controls: controls.length, controlPersisting: count(controls, (r) => r.persists) };
}

function lineResult(t) {
  if (t.measurable < AREAS.lineCandidates || t.controls < AREAS.lineControls) return 'too few measurable loci';
  if (share(t.controlPersisting, t.controls) > RULES.controlMax) return 'controls failed';
  if (share(t.persisting, t.measurable) >= RULES.supportShare) return 'both forms persist';
  if (share(t.persisting, t.measurable) <= RULES.againstShare) return 'second form disappears';
  return 'mixed';
}

/** The decision, from the counts of every library that lost one copy at each locus. */
export function decide({ confirmed, events, counts, minLines = AREAS.minLines, lineShare = AREAS.lineShare }) {
  const used = Object.fromEntries(events.map((e) => [e.id, e.used]));
  const rows = confirmed.map((site) => {
    const c = Object.fromEntries(used[site.event].map((label) => {
      const found = counts[label].find((x) => x.name === site.name);
      if (!found) throw new Error(`No count of ${site.name} in ${label}`);
      return [label, found];
    }));
    const libraries = Object.values(c);
    const persists = libraries.every((x) => both(x, site.kind === 'candidate'));
    const discoveryMinor = Math.min(site.R.with, site.R.without) / site.R.n;
    const powered = libraries.every((x) => forms(x).total * discoveryMinor >= RULES.expectedMinor);
    return { name: site.name, event: site.event, line: site.line, group: site.group, kind: site.kind, contig: site.contig, pos: site.pos, end: site.end, length: site.len,
      discoveryMinor, persists, call: persists ? 'both forms' : site.kind === 'control' || powered ? 'one form' : 'unresolved', counts: c };
  });
  const perEvent = events.map((e) => ({ event: e.id, line: e.line, group: e.group, libraries: e.used, ...tally(rows.filter((r) => r.event === e.id)) }));
  const primary = rows.filter((r) => r.group === 'primary');
  const lines = [...new Set(events.filter((e) => e.group === 'primary').map((e) => e.line))].map((line) => {
    const t = tally(primary.filter((r) => r.line === line));
    return { line, ...t, result: lineResult(t) };
  });
  const p = stratifiedP(perEvent.filter((e) => e.group === 'primary').map((e) => ({ a: e.persisting, n: e.measurable, c: e.controlPersisting, m: e.controls })));
  const informative = lines.filter((l) => l.result !== 'too few measurable loci');
  const showing = (result) => count(informative, (l) => l.result === result);
  let verdict = 'unresolved: mixed result';
  if (informative.length < minLines) verdict = 'unresolved: too few measurable lines';
  else if (showing('both forms persist') >= lineShare * informative.length && p < RULES.alpha) verdict = 'both forms persist in other lines';
  else if (showing('second form disappears') >= lineShare * informative.length) verdict = 'the second form disappears in other lines, as ordinary inheritance predicts';
  return { verdict, primary: tally(primary), stratifiedP: p, informativeLines: informative.length, persistingLines: showing('both forms persist'), lines, events: perEvent, rows };
}
