// Known answers for this Plugin. usage: node check.mjs                      the decision rules alone
//                                    node check.mjs <truth.json> <keep directory> <lose directory>   plus Liatir's answers on artificial reads
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { confirm, decide } from './src/decide.js';
import { LIMITS, FOLLOW_UP } from './src/rules.js';
import { EVENTS, LIBRARIES } from './src/inputs.js';
import { EVENTS as EXAMINED } from '../other-lines/src/inputs.js';
import { qualify, outside } from '../other-lines/src/regions.js';
import { stretchesOf } from '../other-lines/src/markers.js';

// Decisions on invented counts: `plan` gives, for each line, how many of its candidates and of its 6 controls persist.
const seen = (joined, kept, { R = 1 } = {}) => ({ joined, left: kept, right: kept, retained: 2 * kept, conflict: 0,
  copies: { joined: { R: joined * R, L: joined * (1 - R), none: 0 }, retained: { R: 2 * kept * R, L: 2 * kept * (1 - R), none: 0 } } });
const CLONE = seen(170, 30);
function setup(plan, { group = 'primary', total = 60, candidates = 4, R = 1 } = {}) {
  const events = [];
  const confirmed = [];
  const counts = {};
  plan.forEach(([persisting, controls], n) => {
    const line = `line${n}`;
    const event = { id: `${line}:1`, line, group, used: [`${line}-1`, `${line}-2`] };
    events.push(event);
    const mine = [...Array.from({ length: candidates }, (_, i) => ['candidate', i < persisting]), ...Array.from({ length: 6 }, (_, i) => ['control', i < controls])]
      .map(([kind, persists], i) => ({ name: `${event.id}/${i}`, persists, kind, event: event.id, line, group, R: { with: 15, without: 85, n: 100 }, ancestor: CLONE }));
    confirmed.push(...mine);
    // The rarer form is seen in one library only: the libraries of a line are added together.
    for (const label of event.used) counts[label] = mine.map((s) => ({ name: s.name, ...seen(total / 2 * 0.85, s.persists && label.endsWith('-1') ? total * 0.15 : 0, { R }) }));
  });
  return { confirmed, events, counts };
}
const outcome = (plan, options) => decide(setup(plan, options));
const yes = 'both forms persist on a single chromosome copy';
const no = 'the second form disappears, as ordinary inheritance predicts';
assert.equal(outcome([[4, 0], [4, 0], [3, 1], [4, 0]]).verdict, yes);
assert.equal(outcome([[0, 0], [0, 0], [0, 0], [0, 1]]).verdict, no);
assert.equal(outcome([[4, 0], [4, 0], [4, 0]]).verdict, 'unresolved: too few measurable lines');
assert.equal(outcome([[2, 0], [2, 0], [2, 0], [2, 0]], { candidates: 2 }).verdict, 'unresolved: too few measurable candidates');
assert.equal(outcome([[4, 0], [4, 0], [0, 0], [0, 0]]).verdict, 'unresolved: mixed result');
assert.equal(outcome([[4, 6], [4, 6], [4, 6], [4, 0]]).verdict, 'unresolved: mixed result');              // controls persist too
assert.equal(outcome([[4, 0], [4, 0], [4, 0], [4, 0]], { group: 'same place' }).informativeLines, 0);     // only primary places decide
assert.equal(outcome([[4, 0], [4, 0], [4, 0], [4, 0]], { R: 0 }).persistingLines, 0);                     // the rarer form sits on the lost copy
// Depth decides which loci count, whatever they show: at 19 fragments even a candidate with both forms is left out.
const shallow = outcome([[4, 0], [4, 0], [4, 0], [4, 0]], { total: 19 });
assert.deepEqual([shallow.primary.measurable, shallow.rows.filter((r) => r.persists).length], [0, 16]);
// One line must not carry the result: without it the others say nothing.
const plan = setup([[4, 0], [1, 1], [1, 1], [1, 1]], { candidates: 4 });
assert.notEqual(decide(plan).verdict, yes);
// The amount of the rarer form agrees with the clone when the kept copy still makes it.
const amount = outcome([[4, 0], [4, 0], [4, 0], [4, 0]]).primary;
assert.ok(Math.abs(amount.rarerSeen / amount.rarerExpected - 1) < 0.02, JSON.stringify(amount));

// The second analysis decides from two lines, and both must agree.
const second = (plan, options) => decide({ ...setup(plan, options), ...FOLLOW_UP }).verdict;
assert.equal(second([[4, 0], [4, 0]]), yes);
assert.equal(second([[0, 0], [0, 0]]), no);
assert.equal(second([[4, 0], [4, 0], [4, 0], [0, 0]]), 'unresolved: mixed result');
assert.equal(second([[4, 0], [4, 0]], { candidates: 2 }), 'unresolved: too few measurable candidates');
assert.equal(second([[4, 0]], { candidates: 8 }), 'unresolved: too few measurable lines');

const { confirmed: loci } = setup([[4, 0], [4, 0], [4, 0], [4, 0]]);
const clone = (list, f = () => CLONE) => confirm({ loci: list, ancestor: list.map(f) });
assert.equal(clone(loci).verdict, 'continue');
assert.equal(clone(loci.filter((s) => s.line !== 'line0')).verdict, 'stop');
assert.equal(clone(loci, (s) => (s.kind === 'candidate' ? seen(170, 0) : CLONE)).candidates, 0);
assert.equal(clone(loci, () => seen(170, 30, { R: 0 })).candidates, 0);                                    // forms only on the lost copy

// Missing copies from invented marker counts: one marker every 1,000 letters over 1 Mb, one copy missing from 200,000 to 600,000.
const contig = 'c';
const markers = Array.from({ length: 1000 }, (_, i) => ({ contig, stretch: i < 700 ? 0 : i < 850 ? 1 : 2, pos: i * 1000 + 500, a: 'A', b: 'G' }));
const gone = (pos) => pos >= 200000 && pos < 600000;
const run = (one) => qualify({ markers, limits: LIMITS, events: [{ id: 'x:1', line: 'x', contig, start: 100000, stop: 700000 }], libraryNames: ['ancestor', 'x-1', 'x-2'], screens: {
  ancestor: markers.flatMap(() => [100, 100]), 'x-1': markers.flatMap((m) => one(m.pos)), 'x-2': markers.flatMap((m) => (gone(m.pos) ? [0, 20] : [20, 20])) } })[0];
const good = run((pos) => (gone(pos) ? [0, 40] : [40, 40]));
assert.deepEqual([good.usable, good.lostLength, good.used.length, good.markers.length], [true, 400000, 2, 400]);
assert.deepEqual(good.libraries.map((l) => l.typicalDepth), [80, 40]);      // the stretch without a copy does not set the usual depth
assert.deepEqual([305000, 203000, 190000].map((pos) => outside(good, LIMITS)({ pos, end: pos + 1000 })), [null, 'outside the lost windows', 'outside the lost windows']);
assert.deepEqual(run((pos) => (gone(pos) ? [0, 80] : [40, 40])).used, ['x-2']);     // one copy lost and the other doubled
assert.deepEqual(run(() => [40, 40]).used, ['x-2']);                                // both copies still there

const names = Object.keys(LIBRARIES);
assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
for (const e of EVENTS) assert.ok(names.some((l) => l.split('-')[0] === e.line) && e.stop > e.start, e.id);
const primary = EVENTS.filter((e) => e.group === 'primary');
const overlap = (a, b) => a.contig === b.contig && a.start < b.stop && b.start < a.stop;
primary.forEach((a, i) => primary.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b), `${a.id} meets ${b.id}`)));
const again = primary.flatMap((a) => EXAMINED.filter((b) => overlap(a, b)).map((b) => `${a.id} meets ${b.id}`));
const length = (list) => list.reduce((n, s) => n + s.stop - s.start, 0) / 1e6;
console.log(`decision rules hold; ${primary.length} primary places in ${new Set(primary.map((e) => e.line)).size} lines, ${length(primary).toFixed(2)} Mb; ${length(stretchesOf(EVENTS)).toFixed(1)} Mb to read`);
console.log(`primary places named in the other-lines test: ${again.join(', ') || 'none'}`);

const [truthPath, keepDir, loseDir] = process.argv.slice(2);
if (truthPath) {
  const json = (dir, name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));
  const truth = JSON.parse(readFileSync(truthPath, 'utf8'));
  for (const [kind, dir] of [['persisting', keepDir], ['lost', loseDir]]) {
    const [regions, sites, clone, result] = ['regions', 'sites', 'confirm', 'decide'].map((n) => json(dir, n));
    const [event, ...others] = regions.events;
    assert.ok(event.usable && event.used.length === 2 && Math.abs(event.lostLength - 1.5e6) <= 60000, `lost length ${event.lostLength}`);
    assert.ok(others.every((e) => !e.usable));
    const at = (f, list = sites.loci) => list.find((s) => Math.abs(s.pos - f.pos) <= 60);
    // A form in 1% of molecules can pass the long reads by chance. The founding clone must reject it.
    for (const f of truth) if (at(f, clone.confirmed)) assert.equal(at(f, clone.confirmed).kind, f.truth, `${f.truth} at ${f.pos}`);
    for (const s of sites.loci) assert.ok(truth.some((f) => Math.abs(s.pos - f.pos) <= 60), `unplanted ${s.kind} at ${s.pos}`);
    const inside = truth.filter((f) => f.pos > 1.21e6 && f.pos + f.len < 2.69e6);
    const found = (name) => `${inside.filter((f) => f.truth === name && at(f)?.kind === name).length} of ${inside.filter((f) => f.truth === name).length}`;
    const [line] = result.lines;
    assert.equal(line.result, kind === 'persisting' ? 'both forms persist' : 'second form disappears');
    console.log(`${kind} data: one copy missing over ${event.lostLength / 1e6} Mb, ratio ${event.libraries.map((l) => l.copyRatio)}; found ${found('candidate')} candidates and ${found('control')} controls; ` +
      `${line.persisting}/${line.measurable} candidates and ${line.controlPersisting}/${line.controls} controls persist; rarer form ${line.rarerSeen} seen, ${line.rarerExpected.toFixed(0)} expected`);
  }
}
