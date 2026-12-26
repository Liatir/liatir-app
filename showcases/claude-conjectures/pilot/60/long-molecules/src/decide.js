import { stratifiedP } from '../../other-lines/src/decide.js';
import { LIMITS } from './rules.js';

const count = (rows, test) => rows.filter(test).length;
const share = (n, total) => (total ? n / total : 0);
const minorOf = (site) => Math.min(site.R.with, site.R.without) / site.R.n;

/** Enough sites, from the accurate long reads and the lost windows alone. Nothing here depends on a Nanopore form. */
export function enough({ sites, minCandidates = LIMITS.minCandidates, minControls = LIMITS.minControls }) {
  const loci = (kind) => count(sites, (s) => s.kind === kind && s.represents);
  const [candidates, controls] = [loci('candidate'), loci('control')];
  const problems = [];
  if (candidates < minCandidates) problems.push(`${candidates} candidate loci, ${minCandidates} needed`);
  if (controls < minControls) problems.push(`${controls} control loci, ${minControls} needed`);
  return { candidates, controls, verdict: problems.length ? 'stop' : 'continue', problems };
}

/** One locus: both forms on molecules of the kept copy, or one. Depth alone decides whether it counts. */
function judge(site, column) {
  const [withSegment, without, other] = ['1', '0', 'x'].map((form) => count(column, (c) => c === form));
  const total = withSegment + without;
  const rarer = Math.min(withSegment, without);
  const deep = site.kind === 'candidate' ? total * minorOf(site) >= LIMITS.expectedMinor : total >= LIMITS.controlTotal;
  const counts = deep && share(other, total + other) <= LIMITS.maxOther;
  const both = rarer >= LIMITS.form.minMolecules && share(rarer, total) >= LIMITS.form.minShare;
  return { withSegment, without, other, counts, both, call: !counts ? 'does not count' : both ? 'both forms' : 'one form' };
}

/** Two neighbouring candidate sites on the same molecules. */
export function judgePair(first, second, rows, i, j) {
  const seen = { both: 0, first: 0, second: 0, none: 0 };
  for (const { forms } of rows) {
    if (!'01'.includes(forms[i]) || !'01'.includes(forms[j])) continue;
    seen[forms[i] === '1' ? (forms[j] === '1' ? 'both' : 'first') : (forms[j] === '1' ? 'second' : 'none')]++;
  }
  const total = seen.both + seen.first + seen.second + seen.none;
  const counts = total * Math.min(minorOf(first), minorOf(second)) >= LIMITS.expectedPair;
  // With one form left at either site there is nothing to compare.
  const rarest = Math.min(seen.both + seen.first, seen.second + seen.none, seen.both + seen.second, seen.first + seen.none);
  const difference = share(seen.both, seen.both + seen.first) - share(seen.second, seen.second + seen.none);
  return { firstPos: first.pos, secondPos: second.pos, gap: second.pos - first.end, ...seen, counts, difference,
    call: !counts ? 'does not count' : rarest < LIMITS.form.minMolecules ? 'one form left' : difference >= LIMITS.linked ? 'together' : Math.abs(difference) < LIMITS.independent ? 'independent' : 'in between' };
}

/** `places` holds, for each lost stretch, its sites in order and the molecules with one character for each site. */
export function decide({ places, minCandidates = LIMITS.minCandidates, minControls = LIMITS.minControls, minPairs = LIMITS.minPairs }) {
  const loci = [];
  const pairs = [];
  for (const { event, group, sites, rows } of places) {
    sites.forEach((site, i) => {
      if (!site.represents) return;
      loci.push({ event, group, kind: site.kind, contig: site.contig, pos: site.pos, end: site.end, length: site.len, type: site.type,
        discoveryMinor: minorOf(site), ...judge(site, rows.map((r) => r.forms[i])) });
    });
    const candidates = sites.map((site, i) => ({ site, i })).filter(({ site }) => site.kind === 'candidate');
    for (let n = 1; n < candidates.length; n++) {
      const [a, b] = [candidates[n - 1], candidates[n]];
      if (b.site.pos - a.site.end >= LIMITS.minGap) pairs.push({ event, group, contig: a.site.contig, ...judgePair(a.site, b.site, rows, a.i, b.i) });
    }
  }
  const tally = (some) => {
    const [candidates, controls] = ['candidate', 'control'].map((kind) => some.filter((l) => l.kind === kind && l.counts));
    return { candidates: candidates.length, both: count(candidates, (l) => l.both), controls: controls.length, controlBoth: count(controls, (l) => l.both) };
  };
  const events = places.map(({ event, group }) => ({ event, group, ...tally(loci.filter((l) => l.event === event)) }));
  const all = tally(loci);
  const p = stratifiedP(events.map((e) => ({ a: e.both, n: e.candidates, c: e.controlBoth, m: e.controls })));
  let forms = 'unresolved: mixed result';
  if (all.candidates < minCandidates || all.controls < minControls) forms = 'unresolved: too few loci';
  else if (share(all.controlBoth, all.controls) > LIMITS.controlMax) forms = 'unresolved: controls failed';
  else if (share(all.both, all.candidates) >= LIMITS.supportShare && p < LIMITS.alpha) forms = 'both forms sit on whole molecules of the kept copy';
  else if (share(all.both, all.candidates) <= LIMITS.againstShare) forms = 'the second form disappears, as ordinary inheritance predicts';

  const counted = pairs.filter((x) => x.counts);
  const agree = (call) => count(counted, (x) => x.call === call) >= LIMITS.pairShare * counted.length;
  const pairP = stratifiedP(counted.map((x) => ({ a: x.both, n: x.both + x.first, c: x.second, m: x.second + x.none })));
  let linkage = 'unresolved: mixed result';
  if (counted.length < minPairs) linkage = 'unresolved: too few pairs';
  else if (agree('together') && pairP < LIMITS.alpha) linkage = 'neighbouring segments are kept or missing together';
  else if (agree('independent')) linkage = 'neighbouring segments vary independently';
  return { forms, linkage, all, seen: tally(loci.filter((l) => l.group === 'seen')), new: tally(loci.filter((l) => l.group === 'new')),
    p, pairs: { counted: counted.length, together: count(counted, (x) => x.call === 'together'), p: pairP }, events, loci, pairRows: pairs };
}
