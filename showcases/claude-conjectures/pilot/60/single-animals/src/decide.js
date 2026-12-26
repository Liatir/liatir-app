import { stratifiedP } from '../../other-lines/src/decide.js';
import { LIMITS } from './rules.js';

const count = (rows, test) => rows.filter(test).length;
const share = (n, total) => (total ? n / total : 0);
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
 * One locus in one animal. Molecules of the rarer form are counted on each chromosome copy and added up: an ordinary
 * difference leaves none on either copy, whichever way round the two copies of this animal are.
 */
export function judge(site, seen) {
  const { A, B } = seen.tally;
  const n = A.n + B.n;
  const deep = Math.min(A.n, B.n) >= LIMITS.minEach && (site.kind === 'candidate' ? n * site.pooled >= LIMITS.expectedMinor : n >= LIMITS.controlTotal);
  const counts = deep && share(A.other + B.other, n + A.other + B.other) <= LIMITS.maxOther;
  const rare = Math.min(A.with, A.without) + Math.min(B.with, B.without);
  const mixed = rare >= LIMITS.form.minMolecules && share(rare, n) >= LIMITS.form.minShare;
  // A candidate must also show the known pattern: the segment is the rarer form, and its molecules reach as far as the others.
  const clean = mixed && [A, B].every((t) => share(t.with, t.n) <= LIMITS.maxRare) && seen.reach.both;
  const both = site.kind === 'candidate' ? clean : mixed;
  return { counts, rare, both, call: !counts ? 'does not count' : both ? 'both forms' : mixed ? 'unclear' : 'one form' };
}

function judgeAnimal({ label, group, role, sites }) {
  const loci = sites.map(({ site, seen }) => ({ contig: site.contig, pos: site.pos, end: site.end, length: site.len, kind: site.kind, share: site.pooled,
    A: seen.tally.A, B: seen.tally.B, linked: seen.linked, skipped: seen.skipped, ...judge(site, seen) }));
  const [candidates, controls] = ['candidate', 'control'].map((kind) => loci.filter((l) => l.kind === kind && l.counts));
  const t = { candidates: candidates.length, both: count(candidates, (l) => l.both), one: count(candidates, (l) => l.call === 'one form'),
    controls: controls.length, controlBoth: count(controls, (l) => l.both) };
  let result = 'mixed';
  if (t.candidates < LIMITS.animalCandidates || t.controls < LIMITS.animalControls) result = 'too few loci';
  else if (share(t.controlBoth, t.controls) > LIMITS.controlMax) result = 'controls failed';
  else if (share(t.both, t.candidates) >= LIMITS.supportShare) result = 'both forms';
  else if (share(t.candidates - t.one, t.candidates) <= LIMITS.againstShare) result = 'one form';
  return { label, group, role, ...t, result, loci };
}

/** `animals`: label, group, role and, for each locked site, what its molecules show. */
export function decide({ animals, minAnimals = LIMITS.minAnimals, minSpecies = LIMITS.minSpecies }) {
  const judged = animals.map(judgeAnimal);
  const deciding = judged.filter((a) => a.role === 'decides' && a.result !== 'too few loci');
  const species = new Set(deciding.map((a) => a.group)).size;
  const p = stratifiedP(deciding.map((a) => ({ a: a.both, n: a.candidates, c: a.controlBoth, m: a.controls })));
  const showing = (result) => count(deciding, (a) => a.result === result) >= LIMITS.animalShare * deciding.length;
  const alike = judged.some((a) => a.role === 'comparison' && a.candidates >= LIMITS.animalCandidates && share(a.both, a.candidates) > LIMITS.controlMax);
  let verdict = 'unresolved: mixed result';
  if (deciding.length < minAnimals || species < minSpecies) verdict = 'unresolved: too few animals';
  else if (alike) verdict = 'unresolved: the comparison animals show both forms too';
  else if (showing('both forms') && p < LIMITS.alpha) verdict = 'one animal holds both forms on one chromosome copy';
  else if (showing('one form')) verdict = 'one animal holds one form on each chromosome copy';
  return { verdict, animalsCounted: deciding.length, species, p, animals: judged };
}
