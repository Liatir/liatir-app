// Known answers for this Plugin. usage: node check.mjs                      the decision rules alone
//                                    node check.mjs <truth.json> <keep directory> <lose directory>   plus Liatir's answers on artificial reads
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { stratifiedP, decide, confirm } from './src/decide.js';
import { qualify, outside } from './src/regions.js';
import { stretchesOf } from './src/markers.js';
import { EVENTS, LIBRARIES } from './src/inputs.js';
import { AREAS, FOLLOW_UP } from './src/rules.js';
import { fisher } from '../two-forms/src/verdict.js';

const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(a, b), `${a} is not ${b}`);
near(stratifiedP([{ a: 13, n: 13, c: 1, m: 28 }]), fisher(13, 13, 1, 28));
near(stratifiedP([{ a: 3, n: 5, c: 1, m: 6 }]), fisher(3, 5, 1, 6));
near(stratifiedP([{ a: 2, n: 2, c: 0, m: 2 }, { a: 2, n: 2, c: 0, m: 2 }]), 1 / 36);       // 1/6 in each stratum
near(stratifiedP([{ a: 0, n: 4, c: 0, m: 9 }]), 1);
near(stratifiedP([]), 1);

// Decisions on invented counts: `plan` gives, for each line, how many of 5 candidates and 6 controls persist.
const seen = (joined, kept) => ({ joined, left: kept, right: kept, retained: 2 * kept, copies: { joined: { R: joined, L: 0, none: 0 }, retained: { R: 2 * kept, L: 0, none: 0 } } });
function outcome(plan, { group = 'primary', total = 100, limits = {} } = {}) {
  const events = [];
  const confirmed = [];
  const counts = {};
  plan.forEach(([candidates, controls], n) => {
    const line = `line${n}`;
    const event = { id: `${line}:1`, line, group, used: [`${line}-1`, `${line}-2`] };
    events.push(event);
    const mine = [...Array.from({ length: 5 }, (_, i) => ['candidate', i < candidates]), ...Array.from({ length: 6 }, (_, i) => ['control', i < controls])]
      .map(([kind, persists], i) => ({ name: `${event.id}/${i}`, persists, kind, event: event.id, line, group, R: { with: 15, without: 85, n: 100 } }));
    confirmed.push(...mine);
    // A form missing from either library of a line is not persistent.
    for (const label of event.used) counts[label] = mine.map((s) => ({ name: s.name, ...seen(total * 0.85, s.persists || (label.endsWith('-1') && s.kind === 'candidate') ? total * 0.15 : 0) }));
  });
  return decide({ confirmed, events, counts, ...limits });
}
const all = [[5, 0], [5, 0], [4, 1], [5, 0]];
assert.equal(outcome(all).verdict, 'both forms persist in other lines');
assert.equal(outcome([[0, 0], [0, 0], [0, 0], [0, 1]]).verdict, 'the second form disappears in other lines, as ordinary inheritance predicts');
assert.equal(outcome(all.slice(1)).verdict, 'unresolved: too few measurable lines');
assert.equal(outcome([[5, 0], [5, 0], [0, 0], [0, 0]]).verdict, 'unresolved: mixed result');
assert.equal(outcome([[5, 6], [5, 6], [5, 6], [5, 0]]).verdict, 'unresolved: mixed result');       // controls persist too
assert.equal(outcome(all, { group: 'same line' }).verdict, 'unresolved: too few measurable lines');   // only primary events decide
assert.equal(outcome([[0, 0], [0, 0], [0, 0], [0, 0]], { total: 20 }).verdict, 'unresolved: too few measurable lines');   // too shallow to call absence
assert.equal(outcome([[5, 0], [5, 0], [5, 0], [0, 0], [5, 0]]).persistingLines, 4);
// The second analysis needs two measurable lines, and all of them must agree.
const second = (plan) => outcome(plan, { limits: FOLLOW_UP }).verdict;
assert.equal(second([[5, 0], [5, 0]]), 'both forms persist in other lines');
assert.equal(second([[0, 0], [0, 1]]), 'the second form disappears in other lines, as ordinary inheritance predicts');
assert.equal(second([[5, 0], [0, 0]]), 'unresolved: mixed result');
assert.equal(second([[5, 0], [5, 0], [5, 0], [0, 0]]), 'unresolved: mixed result');
assert.equal(second([[5, 0]]), 'unresolved: too few measurable lines');

// Lost stretches from invented marker counts: one marker every 1,000 letters over 1 Mb, copy lost from 200,000 to 600,000.
const contig = 'c';
const markers = Array.from({ length: 1000 }, (_, i) => ({ contig, pos: i * 1000 + 500, a: 'A', b: 'G' }));
const screen = (f) => markers.flatMap((m, i) => f(m.pos, i));
const lostPart = (pos) => pos >= 200000 && pos < 600000;
const events = [{ id: 'x:1', line: 'x', contig, start: 100000, stop: 700000 }];
const run = (one) => qualify({ markers, events, limits: AREAS, libraryNames: ['ancestor', 'x-1', 'x-2'], screens: {
  ancestor: screen((_, i) => (i % 10 ? [100, 100] : [200, 0])), 'x-1': screen(one), 'x-2': screen((pos) => (lostPart(pos) ? [0, 60] : [30, 30])) } })[0];
const good = run((pos) => (lostPart(pos) ? [0, 80] : [40, 40]));
assert.deepEqual([good.usable, good.lostLength, good.used.length, good.markers.length], [true, 400000, 2, 360]);
assert.ok(good.markers.every((m) => m.kept === 71 && m.lost === 65));
assert.deepEqual([305000, 203000, 190000].map((pos) => outside(good, AREAS)({ pos, end: pos + 1000 })), [null, 'outside the lost windows', 'outside the lost windows']);
assert.deepEqual(run((pos) => (lostPart(pos) ? [0, 40] : [40, 40])).used, ['x-2']);     // half the depth: a deletion, not a copy
assert.deepEqual(run(() => [40, 40]).used, ['x-2']);                                     // both copies still there
assert.equal(run((pos) => (lostPart(pos) ? [80, 0] : [40, 40])).markers.length, 0);      // the two samples kept different copies

const names = Object.keys(LIBRARIES);
assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
for (const e of EVENTS) assert.ok(names.some((l) => l.startsWith(`${e.line}-`)) && e.stop - e.start >= 300000, e.id);
const primary = EVENTS.filter((e) => e.group === 'primary');
assert.ok(primary.every((e) => e.line !== 'D5C3' && !(e.contig === 'CP075497.1' && e.start < 3150000)));
console.log(`decision rules hold; ${primary.length} primary events in ${new Set(primary.map((e) => e.line)).size} lines, ${stretchesOf(EVENTS).reduce((n, s) => n + s.stop - s.start, 0) / 1e6} Mb to read`);

const [truthPath, keepDir, loseDir] = process.argv.slice(2);
if (truthPath) {
  const json = (dir, name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));
  const truth = JSON.parse(readFileSync(truthPath, 'utf8'));
  for (const [kind, dir] of [['persisting', keepDir], ['lost', loseDir]]) {
    const [regions, sites, clone, result] = ['regions', 'sites', 'confirm', 'decide'].map((n) => json(dir, n));
    const [event] = regions.events;
    assert.ok(event.usable && event.used.length === 2 && event.lostLength >= 1900000, `lost length ${event.lostLength}`);
    const at = (list, f) => list.filter((s) => Math.abs(s.pos - f.pos) <= 60);
    const found = { candidate: 0, control: 0 };
    for (const f of truth) {
      const [hit] = at(sites.loci, f);
      if (hit?.kind === f.truth) { found[f.truth]++; assert.ok(Math.abs(hit.len - f.len) <= 5); }
      if (f.truth === 'rare') assert.ok(!at(clone.confirmed, f).length); else if (f.truth !== 'candidate') assert.notEqual(hit?.kind, 'candidate', `${f.truth} at ${f.pos}`);
    }
    for (const s of sites.loci) assert.ok(at(truth, s).length, `unplanted ${s.kind} at ${s.pos}`);
    assert.ok(found.candidate >= 9 && found.control >= 8, `found ${JSON.stringify(found)}`);
    const [line] = result.lines;
    assert.equal(line.result, kind === 'persisting' ? 'both forms persist' : 'second form disappears');
    console.log(`${kind} data: lost stretch ${event.lostLength / 1e6} Mb with ${event.markers.length} markers; candidates ${found.candidate}/12, controls ${found.control}/10; ` +
      `${line.persisting}/${line.measurable} candidates and ${line.controlPersisting}/${line.controls} controls persist; ${result.verdict}`);
  }
}
