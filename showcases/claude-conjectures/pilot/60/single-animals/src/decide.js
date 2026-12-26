import { stratifiedP } from '../../other-lines/src/decide.js';
import { LIMITS, DECISION } from './rules.js';

const count = (rows, test) => rows.filter(test).length;
const share = (n, all) => (all ? n / all : 0);
const total = (rows, value) => rows.reduce((n, r) => n + value(r), 0);
const crossing = (site) => site.tally.A.n + site.tally.B.n;

/** Sites closer than a long molecule are one locus, represented by the one that most molecules cross. */
export function lock(sites) {
  const good = sites.filter((s) => !s.reasons.length).sort((a, b) => a.contig.localeCompare(b.contig) || a.pos - b.pos);
  return ['candidate', 'control'].flatMap((kind) => {
    const loci = [];
    let end = null;
    for (const site of good.filter((s) => s.kind === kind)) {
      if (end?.contig === site.contig && site.pos - end.pos <= LIMITS.locusGap) loci.at(-1).push(site);
      else loci.push([site]);
      end = { contig: site.contig, pos: end?.contig === site.contig ? Math.max(end.pos, site.end) : site.end };
    }
    return loci.map((sites) => sites.sort((a, b) => crossing(b) - crossing(a) || a.pos - b.pos)[0]);
  });
}

/**
 * One locus in one animal: molecules that carry the segment on a copy where most do not, added over both copies. An ordinary
 * difference leaves none, whichever way round the two copies of this animal are. Molecules without a segment that most others
 * of their copy have are kept apart, because copying DNA can make them.
 */
export function judge(site, seen) {
  const { A, B } = seen.tally;
  const n = A.n + B.n;
  const counts = Math.min(A.n, B.n) >= DECISION.minEach && share(A.other + B.other, n + A.other + B.other) <= LIMITS.maxOther;
  const [rare, missing] = [['with', 'without'], ['without', 'with']].map(([few, many]) => total([A, B], (t) => (t[few] < t[many] ? t[few] : 0)));
  // Molecules with letters of their own beside the segment come from a third version of the place.
  const found = Math.max(seen.linked.A ?? 0, seen.linked.B ?? 0) > LIMITS.maxLinked ? 0 : rare;
  return { counts, n, found, missing, expected: site.kind === 'candidate' ? n * site.pooled : 0 };
}

/** One animal: how many molecules with a segment, and at how many of its loci, against what the first animal of its group predicts. */
function judgeAnimal({ label, group, role, sites, third, density }) {
  const loci = sites.map(({ site, seen }) => ({ contig: site.contig, pos: site.pos, end: site.end, length: site.len, kind: site.kind, share: site.pooled,
    A: seen.tally.A, B: seen.tally.B, linked: seen.linked, skipped: seen.skipped, kept: seen.kept, ...judge(site, seen) }));
  const [candidates, controls] = ['candidate', 'control'].map((kind) => loci.filter((l) => l.kind === kind && l.counts));
  const t = { candidates: candidates.length, found: total(candidates, (l) => l.found), expected: total(candidates, (l) => l.expected),
    showing: count(candidates, (l) => l.found), controls: controls.length, controlShowing: count(controls, (l) => l.found) };
  t.amount = share(t.found, t.expected);
  // Few molecules leave some loci without one by chance. Spread is the number of loci that show one, against that expectation.
  t.spread = share(t.showing, total(candidates, (l) => 1 - Math.exp(-t.amount * l.expected)));
  let result = 'mixed';
  if (third > DECISION.thirdPlaces) result = 'more than one animal';
  else if (Math.min(t.candidates, t.controls) < DECISION.minLoci || t.expected < DECISION.minExpected) result = 'too few loci';
  else if (share(t.controlShowing, t.controls) > DECISION.controlMax) result = 'controls failed';
  else if (t.amount >= DECISION.bothAmount && t.spread >= DECISION.minSpread) result = 'both forms';
  else if (t.amount <= DECISION.oneAmount) result = 'one form';
  return { label, group, role, third, density, ...t, result, loci };
}

/**
 * `animals`: label, group, role, the share of places with a third version, the candidates per million letters in the first
 * animal of the group and, for each locked site, what the molecules show.
 */
export function decide({ animals, minAnimals = DECISION.minAnimals, minSpecies = DECISION.minSpecies }) {
  const judged = animals.map(judgeAnimal);
  const counted = judged.filter((a) => !['too few loci', 'more than one animal'].includes(a.result));
  const deciding = counted.filter((a) => a.role === 'decides');
  const species = new Set(deciding.map((a) => a.group)).size;
  const p = stratifiedP(deciding.map((a) => ({ a: a.showing, n: a.candidates, c: a.controlShowing, m: a.controls })));
  const agree = (result) => count(deciding, (a) => a.result === result) >= DECISION.animalShare * deciding.length;
  const usual = Math.min(...deciding.map((a) => a.density));
  const alike = judged.some((a) => a.role === 'comparison' && ((counted.includes(a) && a.amount > DECISION.oneAmount) || a.density > DECISION.alikeDensity * usual));
  let verdict = 'unresolved: mixed result';
  if (deciding.length < minAnimals || species < minSpecies) verdict = 'unresolved: too few animals';
  else if (alike) verdict = 'unresolved: the comparison animals show both forms too';
  else if (agree('both forms') && p < DECISION.alpha) verdict = 'one animal holds both forms on one chromosome copy';
  else if (agree('one form')) verdict = 'one animal holds one form on each chromosome copy';
  return { verdict, animalsCounted: deciding.length, species, p, animals: judged };
}
