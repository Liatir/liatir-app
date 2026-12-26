// Known answers for this Plugin. usage: node check.mjs                                 letters, ends and rules alone
//                                       node check.mjs <directory with the records>    plus Liatir's answers on the artificial species
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { align, reverse } from './src/letters.js';
import { isRare, compareSegments, lookThere, direction, decide } from './src/decide.js';
import { cutsOf, learn, bestCut, beats, judgeEnds } from './src/ends.js';

let state = 1;
const random = () => { state = Math.imul(state, 48271) % 2147483647; return Math.abs(state) / 2147483647; };
const letters = (n) => Array.from({ length: n }, () => 'ACGT'[Math.floor(random() * 4)]).join('');
const swap = (s, every) => [...s].map((l, i) => (i % every === every - 1 ? { A: 'C', C: 'G', G: 'T', T: 'A' }[l] : l)).join('');

// Letters: equal, changed, turned around, unrelated, of another length
const one = letters(400);
assert.equal(reverse('AACGT'), 'ACGTT');
assert.deepEqual([align(one, one).equal, align(one, one).changed], [400, 0]);
const seen = compareSegments(one, reverse(swap(one, 20)), '-');
assert.ok(Math.abs(seen.changed - 20) <= 2 && seen.equal >= 378);
assert.equal(compareSegments(one, letters(400), '+'), null);
assert.equal(compareSegments(one, one.slice(0, 250), '+'), null);

// What the other species shows at one place
const copy = (n, m) => ({ with: n, without: m, n: n + m });
const site = (over) => ({ kind: 'candidate', type: 'I', contig: 'x', pos: 5000, len: 400, segment: one, pooled: 0.08, tally: { A: copy(2, 28), B: copy(3, 27) }, ...over });
assert.ok(isRare(site()) && !isRare(site({ tally: { A: copy(15, 15), B: copy(0, 30) } })) && !isRare(site({ kind: 'control' })));
const place = { contig: 'x', pos: 5040, strand: '+', extra: 0, different: 0.02 };
const look = (there, over = {}, genome = '') => lookThere({ site: site(), places: [{ ...place, ...over }], there, genomeThere: () => genome }).shows;
assert.equal(look([site()]), 'rare again');
assert.equal(look([site({ pos: 5200 })]), 'nothing');
assert.equal(look([site({ contig: 'y' })]), 'nothing');
assert.equal(look([site({ segment: letters(400) })]), 'nothing');
assert.equal(look([site({ segment: reverse(one) })]), 'nothing');
assert.equal(look([site({ segment: reverse(one) })], { strand: '-' }), 'rare again');
assert.equal(look([site({ kind: 'control' })]), 'ordinary difference');
assert.equal(look([site({ tally: { A: copy(15, 15), B: copy(0, 30) } })]), 'both forms, not rare');
assert.equal(look([], { extra: 400 }, one), 'whole in the genome');

// The verdicts
const rows = (n, again, kind, changed = 0.02) => Array.from({ length: n }, (_, i) => ({ kind, compared: true, shows: i < again ? 'rare again' : 'nothing', changed, different: 0.02 }));
const both = (segments, ordinary) => { const d = direction({ one: 'x', two: 'y', rows: [...segments, ...ordinary] }); return decide([d, d]); };
const calm = rows(200, 0, 'control');
assert.equal(both(rows(200, 120, 'candidate'), calm), 'the segments are as old as the split between the species, and rare in both');
assert.equal(both(rows(200, 1, 'candidate'), calm), 'the segments are younger than the split between the species');
assert.equal(both(rows(200, 120, 'candidate', 0.001), calm), 'unresolved: the segments changed less than the letters beside them');
assert.equal(both(rows(200, 20, 'candidate'), calm), 'unresolved: between the two');
assert.equal(both(rows(30, 20, 'candidate'), calm), 'unresolved: too few places can be compared');
assert.equal(both(rows(200, 120, 'candidate'), rows(200, 20, 'control')), 'unresolved: ordinary insertions look the same');

// Ends: a cut that can move, a pattern that is found again, and none where none is
assert.equal(cutsOf({ left: `${'G'.repeat(19)}C`, segment: `AC${'T'.repeat(30)}C`, right: `AC${'G'.repeat(20)}` }).length, 4);
const made = (n, pattern) => Array.from({ length: n }, () => { const s = letters(300); return cutsOf({ left: letters(40), segment: pattern ? `${pattern}${s}${reverse(pattern)}` : s, right: letters(40) }); });
const table = learn(made(80, 'TACCGTAAGC'));
const score = (list) => list.map((c) => bestCut(table, c).score);
assert.equal(judgeEnds(beats(score(made(80, 'TACCGTAAGC')), score(made(80)))), 'the same pattern');
assert.equal(judgeEnds(beats(score(made(400)), score(made(400)))), 'no such pattern');
assert.equal(judgeEnds(beats(score(made(40, 'TACCGTAAGC')), score(made(80)))), 'too few');
assert.deepEqual([beats([1, 2, 3], [1, 2, 3]).wins, beats([4, 5], [1, 2]).wins], [0.5, 1]);
console.log('letters, ends and rules: ok');

const [records] = process.argv.slice(2);
if (records) {
  const json = (name) => JSON.parse(readFileSync(join(records, `${name}.json`), 'utf8'));
  const answers = { OLD: 'the segments are as old as the split between the species, and rare in both', NEW: 'the segments are younger than the split between the species', SAME: 'unresolved: the segments changed less than the letters beside them' };
  for (const [pair, answer] of Object.entries(answers)) {
    const { verdict, directions } = json(`decide-${pair}X-${pair}Y`);
    for (const d of directions) console.log(`${d.one} in ${d.two}: ${d.again} of ${d.segments} segments, ${d.ordinaryAgain} of ${d.ordinary} ordinary; changed ${d.change.segment.toFixed(4)}, beside ${d.change.beside.toFixed(4)}`);
    console.log(`${pair} -> ${verdict}`);
    assert.equal(verdict, answer);
  }
  for (const [name, answer] of [['OLDY', 'the same pattern'], ['NEWX', 'no such pattern'], ['SAMEX', 'no such pattern']]) {
    const e = json(`ends-${name}-OLDX`);
    console.log(`ends of ${name}: ${e.wins.toFixed(2)} -> ${e.result}`);
    assert.equal(e.result, answer);
  }
  console.log('artificial species: ok');
}
