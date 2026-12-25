// Known answers for this Plugin. usage: node check.mjs                      the decision rules alone
//                                    node check.mjs <truth.json> <keep directory> <lose directory>   plus Liatir's answers on artificial reads
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { enough, decide } from './src/decide.js';
import { letters, formOf, readMolecules } from './src/molecules.js';
import { wordsOf } from '../two-forms/src/words.js';
import { LIMITS } from './src/rules.js';
import { EVENTS } from './src/inputs.js';

// Invented molecules: `n` rows for each pattern of forms.
const rows = (patterns) => Object.entries(patterns).flatMap(([forms, n]) => Array.from({ length: n }, () => ({ forms })));
const site = (kind, pos, minor = 0.1) => ({ kind, pos, end: pos, len: 300, type: 'I', contig: 'c', represents: true, R: { with: minor * 100, without: 100 - minor * 100, n: 100 } });
const place = (event, sites, patterns, group = 'new') => ({ event, group, sites, rows: rows(patterns) });
// Five places, each with one pair of candidates 5,000 letters apart and two controls.
const five = (patterns) => Array.from({ length: 5 }, (_, i) => place(`e${i}`, [site('candidate', 0), site('candidate', 5000), site('control', 60000), site('control', 90000)], patterns));
const linked = decide({ places: five({ '1111': 10, '0011': 90 }) });
assert.equal(linked.forms, 'both forms sit on whole molecules of the kept copy');
assert.equal(linked.linkage, 'neighbouring segments are kept or missing together');
assert.deepEqual([linked.all.candidates, linked.all.both, linked.all.controls, linked.all.controlBoth, linked.pairs.counted], [10, 10, 10, 0, 5]);
const apart = decide({ places: five({ '1011': 10, '0111': 10, '0011': 80 }) });
assert.equal(apart.forms, 'both forms sit on whole molecules of the kept copy');
assert.equal(apart.linkage, 'neighbouring segments vary independently');
assert.equal(decide({ places: five({ '1111': 4, '1011': 6, '0111': 6, '0011': 84 }) }).linkage, 'unresolved: mixed result');    // between the two limits
const single = decide({ places: five({ '0011': 100 }) });
assert.equal(single.forms, 'the second form disappears, as ordinary inheritance predicts');
assert.equal(single.linkage, 'unresolved: mixed result');            // one form left: nothing to compare
assert.equal(decide({ places: five({ '1111': 10, '0000': 90 }) }).forms, 'unresolved: controls failed');
assert.equal(decide({ places: five({ '1111': 10, '0011': 90 }).slice(0, 2) }).forms, 'unresolved: too few loci');
assert.equal(decide({ places: five({ '1111': 10, '0011': 90 }).slice(0, 2) }).linkage, 'unresolved: too few pairs');
// Depth decides what counts, whatever is seen: at 50 molecules 5 of the rarer form are expected, and 6 are needed.
assert.deepEqual([decide({ places: five({ '1111': 25, '0011': 25 }) }).all.candidates, decide({ places: five({ '1111': 5, '0011': 55 }) }).all.candidates], [0, 10]);
// Molecules that show something else do not vote, and too many of them remove the locus.
assert.equal(decide({ places: five({ '1111': 10, '0011': 90, xx11: 60 }) }).all.candidates, 0);
assert.equal(decide({ places: five({ '1111': 10, '0011': 90, '----': 500 }) }).all.both, 10);
// Two sites less than 1,000 letters apart are no pair.
assert.equal(decide({ places: [place('e', [site('candidate', 0), site('candidate', 900)], { '11': 50, '00': 50 })] }).pairRows.length, 0);

const list = five({}).flatMap((p) => p.sites);
assert.equal(enough({ sites: list }).verdict, 'continue');
assert.equal(enough({ sites: list.filter((s) => s.kind === 'control') }).verdict, 'stop');

// One molecule at an insertion of 300 letters, and the letters read at markers.
const random = (n, seed) => { let s = seed; return Array.from({ length: n }, () => 'ACGT'[(s = (s * 1103515245 + 12345) & 0x7fffffff) >> 16 & 3]).join(''); };
const [left, right, segment, foreign] = [random(1000, 1), random(1000, 2), random(300, 3), random(300, 4)];
const carrier = (inserted) => ({ name: 'm', copy: 'R', rs: 0, re: 2000, seq: Buffer.from(left + inserted + right), blocks: [{ r: 0, q: 0, n: 1000 }, { r: 1000, q: 1000 + inserted.length, n: 1000 }],
  events: inserted ? [{ type: 'I', pos: 1000, len: inserted.length, qs: 1000, qe: 1000 + inserted.length }] : [] });
const at = { type: 'I', pos: 1000, end: 1000, len: 300, segment };
const form = (read) => formOf(read, at, wordsOf(segment, LIMITS.segmentWord));
assert.deepEqual([segment, '', foreign, segment.slice(0, 120)].map((s) => form(carrier(s))), ['1', '0', 'x', 'x']);
assert.equal(form({ ...carrier(''), re: 1300 }), '-');
const read = readMolecules([carrier(segment), { ...carrier(''), copy: 'L' }, { ...carrier(''), copy: 'few' }], [at]);
assert.deepEqual([read.rows.map((r) => r.forms), read.others], [['1'], { L: 1, mixed: 0, few: 1 }]);
assert.deepEqual(letters([carrier(segment)], [{ pos: 5, a: left[5], b: 'N' }, { pos: 1500, a: 'N', b: right[500] }, { pos: 1999, a: 'N', b: 'N' }]), [1, 0, 0, 1, 0, 0]);

const overlap = (a, b) => a.contig === b.contig && a.start < b.stop && b.start < a.stop;
EVENTS.forEach((a, i) => EVENTS.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b), `${a.id} meets ${b.id}`)));
console.log(`decision rules hold; ${EVENTS.length} places, ${(EVENTS.reduce((n, e) => n + e.stop - e.start, 0) / 1e6).toFixed(2)} Mb`);

const [truthPath, keepDir, loseDir] = process.argv.slice(2);
if (truthPath) {
  const json = (dir, name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));
  const truth = JSON.parse(readFileSync(truthPath, 'utf8'));
  const near = (pos) => truth.find((f) => Math.abs(f.pos - pos) <= 60);
  for (const [kind, dir] of [['keep', keepDir], ['lose', loseDir]]) {
    const [lost, sites, result] = ['lost', 'sites', 'decide'].map((n) => json(dir, n));
    const [event] = lost.events;
    assert.ok(event.usable && event.used.length === 2 && event.lostLength >= 1.3e6 && event.lostLength <= 1.52e6, `lost length ${event.lostLength}`);
    for (const s of sites.sites) assert.equal(near(s.pos)?.truth, s.kind, `${s.kind} at ${s.pos}`);
    for (const l of result.loci.filter((x) => x.counts)) assert.equal(l.both, l.kind === 'candidate' && kind === 'keep', `${l.kind} at ${l.pos}`);
    const pairs = result.pairRows.filter((p) => p.counts && near(p.secondPos).second && p.gap < 10000);
    if (kind === 'keep') for (const p of pairs) assert.equal(p.call === 'together', near(p.secondPos).pair === 'linked', `pair at ${p.firstPos}`);
    const planted = (name) => truth.filter((f) => f.truth === name).length;
    console.log(`${kind}: ${event.lostLength / 1e6} Mb lost, ${event.markers.length} markers; ${sites.sites.filter((s) => s.kind === 'candidate').length} of ${planted('candidate')} candidates and ${sites.sites.filter((s) => s.kind === 'control').length} of ${planted('control')} controls found; ` +
      `${result.all.both}/${result.all.candidates} candidate and ${result.all.controlBoth}/${result.all.controls} control loci with both forms; pairs ${pairs.map((p) => `${near(p.secondPos).pair} ${p.both}/${p.first}/${p.second}/${p.none} ${p.call}`).join('; ')}`);
    console.log(`  ${result.forms} | ${result.linkage}`);
  }
}
