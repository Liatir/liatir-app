// Known answers for this Plugin. usage: node check.mjs                                 the rules alone, on invented molecules
//                                       node check.mjs <truth.json> <records directory>   plus Liatir's answers on the artificial animals
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { molecules, splitCopies, thirdVersion, equalReach } from './src/place.js';
import { lock, judge, decide } from './src/decide.js';
import { wordsOf } from '../two-forms/src/words.js';

// Copies of one molecule: both ends within ten letters, letters that were not aligned included.
const read = (rs, re, clip = 0) => ({ name: `${rs}-${re}`, rs, re, qs: clip, qe: clip + re - rs, seq: Buffer.alloc(clip + re - rs, 65), blocks: [{ r: rs, q: clip, n: re - rs }], events: [] });
assert.deepEqual(molecules([read(100, 9000), read(104, 8995), read(100, 7000), read(300, 9000, 197), read(125, 9000)]).molecules.map((m) => m.twins.length).sort(), [0, 0, 2]);

// Two copies that differ every 100 letters. Molecules that switch copy, or see too few differences, do not vote.
const text = (marks) => Buffer.from(Array.from({ length: 9000 }, (_, i) => (i % 100 === 50 ? marks(i) : 'A')).join(''), 'latin1');
const mol = (marks, name) => ({ ...read(0, 9000), name, seq: text(marks) });
const some = [...Array.from({ length: 30 }, () => mol(() => 'C', 'A')), ...Array.from({ length: 25 }, () => mol(() => 'G', 'B')), mol((i) => (i < 4500 ? 'C' : 'G'), 'switch')];
const split = splitCopies(some, { pos: 4500, end: 4500 });
const names = new Map(some.map((m, i) => [m.name, split.copies[i]]));
assert.equal(split.markers.length, 90);
assert.deepEqual([names.get('switch'), new Set([names.get('A'), names.get('B')]).size, split.copies.filter((c) => c === names.get('A')).length], ['switch', 2, 30]);
assert.deepEqual(splitCopies(some.slice(0, 30), { pos: 4500, end: 4500 }).markers, []);      // one copy only: nothing to tell apart
// A third version is a group of molecules that share differences. Scattered errors are not.
const [plain, odd] = [mol(() => 'C', 'p'), mol((i) => (i > 3000 && i < 3400 ? 'T' : 'C'), 'o')];
assert.equal(thirdVersion([...Array(30).fill(plain), ...Array(4).fill(odd)], { pos: 4500, end: 4500 }).found, true);
assert.equal(thirdVersion([...Array(30).fill(plain), ...[1, 2, 3, 4].map((k) => mol((i) => (i === k * 100 + 50 ? 'T' : 'C'), 'e'))], { pos: 4500, end: 4500 }).found, false);
const error = (i, k) => (i === 3150 ? k < 12 : i === 3250 && k >= 9 && k < 21);          // two frequent errors that meet on three molecules
assert.equal(thirdVersion(Array.from({ length: 100 }, (_, k) => mol((i) => (error(i, k) ? 'T' : 'C'), 'e')), { pos: 4500, end: 4500 }).found, false);
const reach = (l, r) => ({ rs: 5000 - l, re: 5000 + r });
const wide = Array.from({ length: 20 }, (_, i) => reach(1000 + i * 300, 7000 - i * 300));
assert.deepEqual([wide.slice(3, 15), [reach(690, 5000), reach(700, 4000), reach(705, 6000), reach(680, 5000)]].map((rare) => equalReach(rare, wide, { pos: 5000, end: 5000 })), [true, false]);

// Loci, and one locus in one animal.
const tally = (a, b, c, d) => ({ A: { with: a, without: b, n: a + b, other: 0 }, B: { with: c, without: d, n: c + d, other: 0 } });
const site = (kind, pos, t = tally(8, 72, 8, 72)) => ({ kind, pos, end: pos, len: 300, contig: 'c', pooled: (t.A.with + t.B.with) / (t.A.n + t.B.n), reasons: [], tally: t });
assert.deepEqual(lock([site('candidate', 0), site('candidate', 15000, tally(9, 81, 9, 81)), site('candidate', 34000), site('candidate', 80000), { ...site('candidate', 200000), reasons: ['x'] }, site('control', 100)]).map((s) => s.pos), [15000, 80000, 100]);
const judged = (t) => { const { counts, found, missing } = judge(site('candidate', 0), { tally: t, linked: {} }); return counts ? [found, missing] : null; };
assert.deepEqual([tally(7, 63, 0, 70), tally(2, 68, 1, 69), tally(3, 25, 0, 6), tally(70, 0, 0, 70), tally(60, 10, 0, 70), tally(60, 10, 3, 67)].map(judged), [[7, 0], [3, 0], null, [0, 0], [0, 10], [3, 10]]);
assert.equal(judge(site('candidate', 0), { tally: tally(0, 25, 0, 25), linked: {} }).expected, 5);       // the segment is on 10% of the molecules of the first animal

assert.equal(judge(site('candidate', 0), { tally: tally(7, 63, 0, 70), linked: { A: 5, B: null } }).found, 0);       // molecules of a third version

// The verdict over animals. Every second candidate shows the segment when few molecules cross it.
const loci = (kind, n, t) => Array.from({ length: n }, (_, i) => ({ site: site(kind, i), seen: { tally: t(i), linked: {} } }));
const [yes, few, no, fixed, noisy, spots] = [() => tally(8, 72, 0, 80), (i) => tally(i % 2, 8, 0, 8), () => tally(0, 80, 0, 80), () => tally(80, 0, 0, 80), () => tally(70, 0, 1, 79), (i) => (i % 3 ? tally(0, 80, 0, 80) : tally(20, 60, 20, 60))];
const animal = (label, t, controls = fixed, role = 'decides', n = 40) => ({ label, group: label.split('-')[0], role, third: 0, density: role === 'decides' ? 2 : 0, sites: [...loci('candidate', n, t), ...loci('control', n, controls)] });
const six = (t, controls) => ['X-b', 'X-c', 'X-d', 'Y-b', 'Y-c', 'Y-d'].map((l) => animal(l, t, controls));
assert.deepEqual([animal('X-b', yes), animal('X-b', few), animal('X-b', no), animal('X-b', spots), animal('X-b', yes, noisy), animal('X-b', yes, fixed, 'decides', 5), { ...animal('X-b', yes), third: 0.9 }].map((a) => decide({ animals: [a] }).animals[0].result),
  ['both forms', 'both forms', 'one form', 'mixed', 'controls failed', 'too few loci', 'more than one animal']);
const verdict = (animals) => decide({ animals }).verdict;
assert.equal(verdict(six(yes)), 'one animal holds both forms on one chromosome copy');
assert.equal(verdict(six(few)), 'one animal holds both forms on one chromosome copy');
assert.equal(verdict(six(no)), 'one animal holds one form on each chromosome copy');
assert.equal(verdict([...six(yes).slice(0, 4), ...six(no).slice(4)]), 'unresolved: mixed result');
assert.equal(verdict(six(yes, noisy)), 'unresolved: mixed result');
assert.equal(verdict(six(yes).slice(0, 4)), 'unresolved: too few animals');
assert.equal(verdict(six(yes).map((a, i) => ({ ...a, third: i < 2 ? 0.9 : 0.02 }))), 'unresolved: too few animals');
assert.equal(verdict(['b', 'c', 'd', 'e', 'f'].map((l) => animal(`X-${l}`, yes))), 'unresolved: too few animals');
assert.equal(verdict([...six(yes), animal('T-b', yes, fixed, 'comparison')]), 'unresolved: the comparison animals show both forms too');
assert.equal(verdict([...six(yes), animal('T-b', no, fixed, 'comparison')]), 'one animal holds both forms on one chromosome copy');
assert.equal(verdict([...six(yes), { ...animal('T-b', no, fixed, 'comparison'), density: 1 }]), 'unresolved: the comparison animals show both forms too');
console.log('the rules hold');

const [truthPath, dir] = process.argv.slice(2);
if (truthPath) {
  const truth = JSON.parse(readFileSync(truthPath, 'utf8')).map((f) => ({ ...f, words: wordsOf(f.segment, 15) }));
  const json = (name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));
  const shared = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)); };
  const planted = (s) => { const words = wordsOf(s.segment, 15); return truth.filter((f) => f.truth !== 'mobile element').find((f) => shared(words, f.words) > 0.5)?.truth ?? 'other'; };
  const locked = json('lock-ART-a').sites;
  const tallyOf = (list) => list.reduce((n, x) => ({ ...n, [x]: (n[x] ?? 0) + 1 }), {});
  for (const kind of ['candidate', 'control']) {
    const found = tallyOf(locked.filter((s) => s.kind === kind).map(planted));
    console.log(`locked as ${kind}:`, found, `of ${truth.filter((f) => f.truth === kind).length}`);
    assert.deepEqual(Object.keys(found), [kind]);
    assert.ok(found[kind] >= 0.8 * truth.filter((f) => f.truth === kind).length);
  }
  for (const a of ['a', 'b', 'c', 'd', 'e']) { const l = json(`look-ART-${a}`); console.log(`ART-${a}: molecules per copy ${l.perCopy}, third version in ${(100 * l.third).toFixed(1)}% of places, switched ${(100 * l.switched).toFixed(2)}%`); assert.equal(l.third > 0.5, a === 'd'); }
  const { animals } = json('decide');
  for (const a of animals) console.log(`${a.label}: molecules with a segment ${a.found} of ${a.expected.toFixed(0)}, candidates ${a.showing} of ${a.candidates}, controls ${a.controlShowing} of ${a.controls}: ${a.result}`);
  assert.deepEqual(Object.fromEntries(animals.map((a) => [a.label, a.result])), { 'ART-b': 'both forms', 'ART-c': 'one form', 'ART-d': 'more than one animal', 'ART-e': 'both forms' });
}
