import { RULES } from './rules.js';

export const DESCENDANTS = { test: ['D5C3-45', 'D5C3-81'], comparison: ['H3C4-68', 'H3C4-133'] };

/** Share of molecules in each form. A retained segment has two ends, so its two counts are averaged. */
export function forms(c) {
  const withSegment = (c.left + c.right) / 2;
  const total = c.joined + withSegment;
  return { withSegment, total, minor: total ? Math.min(c.joined, withSegment) / total : 0, rarer: c.joined < withSegment ? 'joined' : 'retained' };
}

/** Both forms seen, each junction supported. `linked` also asks that the rarer form sits on the retained copy. */
export function both(c, linked, limits = RULES) {
  const f = forms(c);
  if (c.joined < limits.minFragments || c.retained < limits.minFragments || Math.min(c.left, c.right) < limits.minBoundary || f.minor < limits.minShare) return false;
  if (!linked) return true;
  const { R, L } = c.copies[f.rarer];
  return R + L >= limits.minLinked && R / (R + L) >= limits.linkedShare;
}

const logFactorial = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
/** One-sided Fisher exact test: at least a of n against c of m. */
export function fisher(a, n, c, m) {
  const k = a + c;
  const term = (x) => Math.exp(logFactorial(n) - logFactorial(x) - logFactorial(n - x) + logFactorial(m) - logFactorial(k - x) - logFactorial(m - k + x)
    - logFactorial(n + m) + logFactorial(k) + logFactorial(n + m - k));
  let p = 0;
  for (let x = a; x <= Math.min(n, k); x++) if (k - x <= m) p += term(x);
  return Math.min(1, p);
}

/** Both forms tied to the chromosome copy that D5C3 later retained. */
export const onRetainedCopy = (c) => c.copies.joined.R >= RULES.minLinked && c.copies.retained.R >= RULES.minLinked;

/** Loci whose two forms are also present in the founding clone, for candidates on the retained copy itself. */
export function confirm(sites, ancestor) {
  const at = new Map(ancestor.map((c) => [c.pos + c.kind, c]));
  const loci = sites.filter((s) => s.represents).map((s) => ({ ...s, ancestor: at.get(s.pos + s.kind) }));
  const confirmed = loci.filter((s) => s.ancestor && both(s.ancestor, false) && (s.kind === 'control' || onRetainedCopy(s.ancestor)));
  const n = (kind) => confirmed.filter((s) => s.kind === kind).length;
  const problems = [];
  if (n('candidate') < RULES.minLoci) problems.push(`${n('candidate')} candidate loci confirmed, ${RULES.minLoci} needed`);
  if (n('control') < RULES.minControls) problems.push(`${n('control')} control loci confirmed, ${RULES.minControls} needed`);
  return { loci, confirmed, candidates: n('candidate'), controls: n('control'), verdict: problems.length ? 'stop' : 'continue', problems };
}

/** The decision on the confirmed loci from the four descendant libraries. */
export function decide(confirmed, counts) {
  const at = Object.fromEntries(Object.entries(counts).map(([lib, list]) => [lib, new Map(list.map((c) => [c.pos + c.kind, c]))]));
  const rows = confirmed.map((site) => {
    const c = Object.fromEntries(Object.keys(at).map((lib) => [lib, at[lib].get(site.pos + site.kind)]));
    const persists = DESCENDANTS.test.every((lib) => both(c[lib], site.kind === 'candidate'));
    const discoveryMinor = Math.min(site.R.with, site.R.without) / site.R.n;
    const powered = DESCENDANTS.test.every((lib) => forms(c[lib]).total * discoveryMinor >= RULES.expectedMinor);
    const comparison = DESCENDANTS.comparison.every((lib) => both(c[lib], false));
    return { pos: site.pos, end: site.end, length: site.len, type: site.type, kind: site.kind, locus: site.locus, discoveryMinor, persists,
      call: persists ? 'both forms' : site.kind === 'control' || powered ? 'one form' : 'unresolved', comparison, counts: c };
  });
  const candidates = rows.filter((r) => r.kind === 'candidate');
  const controls = rows.filter((r) => r.kind === 'control');
  const resolved = candidates.filter((r) => r.call !== 'unresolved');
  const persisting = candidates.filter((r) => r.persists).length;
  const controlPersisting = controls.filter((r) => r.persists).length;
  const share = resolved.length ? persisting / resolved.length : 0;
  const controlShare = controls.length ? controlPersisting / controls.length : 1;
  const p = fisher(persisting, resolved.length, controlPersisting, controls.length);
  let verdict;
  if (controlShare > RULES.controlMax) verdict = 'controls failed: ordinary inherited differences also appear to persist';
  else if (resolved.length < RULES.minLoci) verdict = 'unresolved: too few measurable loci';
  else if (share >= RULES.supportShare && p < RULES.alpha) verdict = 'both forms persist on one chromosome copy';
  else if (share <= RULES.againstShare) verdict = 'the second form disappears, as ordinary inheritance predicts';
  else verdict = 'unresolved: mixed result';
  return { verdict, candidates: candidates.length, resolved: resolved.length, persisting, controls: controls.length, controlPersisting, fisherP: p,
    comparisonBoth: { candidates: candidates.filter((r) => r.comparison).length, controls: controls.filter((r) => r.comparison).length }, rows };
}
