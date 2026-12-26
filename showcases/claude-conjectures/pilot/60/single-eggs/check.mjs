// Known answers for this Plugin. usage: node check.mjs                                 the rules alone, on invented counts
//                                       node check.mjs <truth.json> <records directory>   plus Liatir's answers on the artificial lines
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { confirm, lostCopy, compare, oneGenome, sameShare, rankCorrelation } from './src/decide.js';
import { DECISION } from './src/rules.js';

/** Counts of one site: fragments without the segment, and with it at each end, on each copy. */
const seen = (without, A, B = 0) => ({ joined: without, left: A + B, right: A + B, retained: 2 * (A + B), conflict: 0, beside: { R: 0, L: 0 },
  copies: { joined: { R: without, L: 0, none: 0 }, retained: { R: 2 * A, L: 2 * B, none: 0 } } });
const site = (over) => ({ kind: 'candidate', pos: 1, founding: seen(180, 10, 10), now: seen(90, 5, 5), lost: null, read: false, ...over });
assert.deepEqual([seen(90, 5, 5), seen(97, 0), seen(60, 20, 20), seen(20, 1), seen(94, 3)].map((now) => compare(site({ now })).call),
  ['same share', 'settled', 'settled', 'does not count', 'between']);
assert.deepEqual(confirm({ sites: [{ kind: 'candidate' }, { kind: 'candidate' }, { kind: 'candidate' }, { kind: 'control' }], ancestor: [seen(90, 5, 5), seen(90, 0), seen(50, 50), seen(50, 50)] }).length, 2);

const letters = [[10, 'A', 'C'], [20, 'G', 'T'], [30, 'A', 'T']];
const stretch = (kept, lost = Array(4).fill(true)) => ({ lost, markers: letters.map(([pos, A, B]) => ({ pos, kept: (kept === 'A' ? A : B).charCodeAt(0) })) });
const here = { pos: 60000, end: 60000, letters };
assert.deepEqual([lostCopy(here, stretch('A')), lostCopy(here, stretch('B')), lostCopy(here, stretch('A', [true, false, true])), lostCopy(here, undefined)], ['L', 'R', null, null]);

const line = (name, sites) => ({ line: name, sites });
const many = (n, over) => Array.from({ length: n }, () => site(over));
const lost = (now) => ['a', 'b', 'c', 'd'].map((l) => line(l, many(4, { lost: 'L', now })));
assert.equal(oneGenome({ lines: lost(seen(90, 5, 0)) }).verdict, 'one genome: fragments with the segments have lost the same copy');
assert.equal(oneGenome({ lines: lost(seen(90, 5, 5)) }).verdict, 'two genomes: fragments with the segments keep the copy that the line lost');
assert.equal(oneGenome({ lines: lost(seen(90, 8, 2)) }).verdict, 'unresolved: mixed result');
assert.equal(oneGenome({ lines: lost(seen(90, 5, 0)).slice(0, 2) }).verdict, 'unresolved: too few lines');
assert.equal(oneGenome({ lines: lost(seen(90, 5, 0)).map((l) => ({ ...l, sites: l.sites.map((s) => ({ ...s, read: true })) })) }).verdict, 'unresolved: too few lines');

const lines = (n, now) => Array.from({ length: n }, (_, i) => line(`l${i}`, many(DECISION.lineSites, { now })));
const enough = DECISION.shareLines;
assert.equal(sameShare({ lines: lines(enough, seen(90, 5, 5)) }).verdict, 'the lines keep the share of the founding culture');
assert.equal(sameShare({ lines: lines(enough, seen(100, 0)) }).verdict, 'the lines settled on one form, as ordinary inheritance predicts');
assert.equal(sameShare({ lines: [...lines(enough / 2, seen(100, 0)), ...lines(enough / 2 + 1, seen(90, 5, 5))] }).verdict, 'unresolved: mixed result');
assert.equal(sameShare({ lines: lines(enough - 1, seen(90, 5, 5)) }).verdict, 'unresolved: too few lines');
assert.equal(sameShare({ lines: lines(enough, seen(90, 5, 5)), read: true }).verdict, 'unresolved: too few lines');
assert.deepEqual([rankCorrelation([1, 2, 3, 4], [10, 20, 30, 40]), rankCorrelation([1, 2, 3], [3, 2, 1])].map((x) => Math.round(x * 100)), [100, -100]);
console.log('the rules hold');

const [truthPath, dir] = process.argv.slice(2);
if (truthPath) {
  const truth = JSON.parse(readFileSync(truthPath, 'utf8'));
  const json = (name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));
  const { sites } = json('confirm');
  for (const s of sites) assert.equal(truth.find((f) => Math.abs(f.pos - s.pos) <= 60)?.truth, s.kind, `${s.kind} at ${s.pos}`);
  for (const kind of ['candidate', 'control']) console.log(`${kind}: ${sites.filter((s) => s.kind === kind).length} of ${truth.filter((f) => f.truth === kind).length} confirmed`);
  const result = json('decide');
  for (const l of result.oneGenome.new.lines) console.log(`lost copy, ${l.line}: ${l.sites} sites, ${l.lost} fragments on the lost copy, ${l.kept} on the kept one, ${l.predicted.toFixed(1)} predicted by two genomes`);
  for (const l of result.sameShare.new.lines) console.log(`share, ${l.line}: ${l['same share']} same, ${l.settled} settled, ${l.between} between of ${l.counted}; rank correlation ${l.correlation?.toFixed(2)}`);
  const [one, two] = ['One', 'Two'].map((n) => result.oneGenome.new.lines.find((l) => l.line === n));
  assert.ok(one.counts && one.lost <= 0.1 * one.predicted && two.counts && two.lost >= 0.5 * two.predicted);
  assert.deepEqual(['Same', 'Settled', 'One'].map((n) => result.sameShare.new.lines.find((l) => l.line === n).result), ['same share', 'settled', 'same share']);
}
