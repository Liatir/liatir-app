// Known answers for this Plugin. usage: node check.mjs                                             the counting and the rules alone
//                                       node check.mjs <truth.json> <directory with the records>   plus Liatir's answers on the artificial nuclei
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { Places, Seen, K } from './src/places.js';
import { binsOf } from './src/genome.js';
import { tail, limits, meetings, decide, heldBy, clean, listMeetings, splitMeetings } from './src/decide.js';

let state = 1;
const random = () => { state = Math.imul(state, 48271) % 2147483647; return Math.abs(state) / 2147483647; };
const letters = (n) => Array.from({ length: n }, () => 'ACGT'[Math.floor(random() * 4)]).join('');
const reverse = (s) => [...s].reverse().map((l) => ({ A: 'T', C: 'G', G: 'C', T: 'A' })[l]).join('');

// Places: both strands, words that lie twice, unknown letters
const text = letters(5000);
const twice = letters(40);
const genome = Buffer.from(`${text}N${twice}N${twice}`);
const index = new Places(14);
index.add(genome, 0, genome.length, 0);
const find = (s) => { const out = []; index.find(Buffer.from(s), 0, s.length, (place, same, start) => out.push([place, same, start])); return out; };
assert.deepEqual(find(text.slice(100, 100 + K + 2)), [[100, true, 0], [101, true, 1], [102, true, 2]]);
assert.deepEqual(find(reverse(text.slice(100, 100 + K + 1))), [[101, false, 0], [100, false, 1]]);
assert.deepEqual(find(twice), []);
assert.equal(find(`${text.slice(0, 20)}N${text.slice(21, 60)}`).length, 39 - K + 1);
assert.equal(find(letters(3000)).length, 0);
const seen = new Seen(8);
assert.deepEqual([[5, 1], [5, 2], [5, 1], [1, 5]].map(([a, b]) => seen.first(a, b)), [true, true, false, true]);
const bins = binsOf([{ length: 250 }, { length: 100 }], 100);
assert.deepEqual([bins.total, bins.of(0, 249), bins.of(1, 0), ...bins.contigOf], [4, 2, 3, 0, 0, 0, 1]);

// Chance
assert.ok(Math.abs(tail(3, 1) - 0.0803) < 1e-4 && tail(0, 5) === 1 && tail(100, 5) < 1e-60);
assert.deepEqual(limits(10).map((x) => x.toFixed(2)), ['4.80', '18.39']);
assert.equal(limits(0)[0], 0);

/** A library of 40 sites of each kind on two chromosomes, one in each bin of 1,000 contacts with the bins of the other chromosome. */
function library(met, { controls = 8, scale = 1 } = {}) {
  const sites = ['segment', 'ordinary'].flatMap((kind) => Array.from({ length: 40 }, (_, i) => ({ kind, words: 300, bin: i })));
  const size = 40;
  const rows = Array.from({ length: size }, (_, i) => Array.from({ length: size - i }, (_, j) => ((i < 20) !== (i + j < 20) ? 50 * scale : 0)));
  const special = [];
  const add = (one, two, pairs) => { for (let n = 0; n < pairs; n++) special.push([n % 20, one + (n % 20), 20 + Math.floor(n / 20), two + 20 + Math.floor(n / 20)]); };
  add(0, 0, met);
  add(40, 40, controls);
  // Other contacts of every site, for each 1,000 contacts of its bin: 5 with letters of a segment, 14 with an ordinary insertion
  for (let i = 0; i < 40; i++) { const partner = (n) => (i < 20 ? 20 : 0) + (n % 20); for (let n = 0; n < 5 * scale; n++) special.push([i, i, partner(n), -1]); for (let n = 0; n < 14 * scale; n++) special.push([i, 40 + i, partner(n), -1]); }
  return { sites, special, similar: [], maps: { other: rows, far: rows.map((r) => r.map(() => 0)) }, reads: sites.map((s) => (s.kind === 'segment' ? 10 : 100)) };
}
const base = library(0);
assert.ok(Math.abs(heldBy(base) - 0.055) < 1e-9);
const one = meetings({ rows: base.maps.other, special: base.special, sites: base.sites, similar: [], one: 'segment', two: 'segment' });
assert.equal(one.met, 0);
// 20 bins against 20 bins, 50 contacts each, 5 of 1,000 ends in the segment: 400 pairs of sites x 50 x 0.005 x 0.005
assert.ok(Math.abs(one.expected - 400 * (1 - Math.exp(-50 * 0.005 ** 2))) < 1e-6);
const paired = library(3);
assert.equal(meetings({ ...paired, rows: paired.maps.other, one: 'segment', two: 'segment' }).met, 3);
assert.equal(meetings({ ...paired, special: [...paired.special, ...paired.special.slice(0, 3)], rows: paired.maps.other, one: 'segment', two: 'segment' }).met, 3);
assert.equal(meetings({ ...paired, similar: ['0 20'], rows: paired.maps.other, one: 'segment', two: 'segment' }).met, 2);
// Second homes: a few contacts too many with one region are ignored, and a site that has mostly such contacts is left out
const homes = library(0, { scale: 12 });
homes.special.push(...Array.from({ length: 24 }, () => [1, 41, 25, -1]), ...Array.from({ length: 100 }, () => [2, 42, 25, -1]));
const cleaned = clean(homes);
assert.deepEqual([cleaned.secondHomes, cleaned.sites[41].kind, cleaned.sites[42].kind], [{ segment: 0, ordinary: 1 }, 'ordinary', 'second home']);
assert.deepEqual([1, 2, 3].map((k) => cleaned.special.filter(([, i, b]) => i === 40 + k && b === 25).length), [0, 0, homes.special.filter(([, i, b]) => i === 43 && b === 25).length]);
assert.deepEqual(clean(library(8, { scale: 4 })).secondHomes, { segment: 0, ordinary: 0 });
const verdict = (met, over) => { const l = library(met, over); const d = decide(l); return d.verdict; };
const big = { scale: 4, controls: 2 };
const seenBig = decide(library(0, big)).other;
big.controls = Math.round(seenBig['ordinary-ordinary'].expected);
const { expected, together } = decide(library(0, big)).other['segment-segment'];
assert.ok(together > 10 && expected < 3);
assert.equal(verdict(Math.round(together), big), 'the segments sit in the same few nuclei');
assert.equal(verdict(Math.round(expected), big), 'the segments do not share their nuclei');
assert.equal(verdict(Math.round(expected + 0.4 * (together - expected)), big), 'the segments share their nuclei in part');
assert.equal(verdict(Math.round(together), { ...big, controls: 5 * big.controls }), 'unresolved: ordinary insertions do not meet as often as their places');
assert.equal(verdict(0, { scale: 1, controls: 0 }), 'unresolved: too few contacts');
// The parts of the list add up to the whole
const mixed = library(12, { scale: 4 });
mixed.sites.forEach((s, i) => Object.assign(s, { share: 0.02 + 0.002 * ((i * 7) % 40), len: 25 * (i + 1), contig: 'c', pos: i }));
const whole = decide(mixed).other['segment-segment'];
const parts = splitMeetings(mixed);
for (const what of ['met', 'expected']) assert.ok(Math.abs(['rarer-rarer', 'rarer-commoner', 'commoner-commoner'].reduce((n, k) => n + parts[k][what], 0) - whole[what]) < 1e-9);
assert.deepEqual([parts['with second homes'].met, parts['under 1,000 letters'].met, listMeetings(mixed).length, whole.met], [12, 12, 12, 12]);
console.log('counting and rules: ok');

const [truthFile, records] = process.argv.slice(2);
if (truthFile) {
  const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
  const truth = json(truthFile);
  const { sites } = json(join(records, 'lock.json'));
  const near = (a, b) => a.contig === b.contig && Math.abs(a.pos - b.pos) < 60;
  const listed = (kind) => truth.filter((t) => t.kind === kind).map((t) => sites.find((s) => near(s, t))?.kind);
  assert.ok(sites.every((s) => truth.some((t) => near(s, t))));
  assert.ok([...listed('mobile element'), ...listed('repeat')].every((k) => !k));
  assert.ok(listed('ordinary').every((k) => k === 'ordinary') && listed('segment').every((k) => !k || k === 'segment') && listed('segment').filter(Boolean).length > 60);
  const answers = { together: 'the segments sit in the same few nuclei', apart: 'the segments do not share their nuclei', half: 'the segments share their nuclei in part' };
  for (const [name, answer] of Object.entries(answers)) {
    const d = json(join(records, `decide-${name}.json`));
    const m = d.other['segment-segment'];
    console.log(`${name}: ${m.met} met, ${m.expected.toFixed(1)} by chance, ${m.together.toFixed(1)} together, held by ${(100 * d.held).toFixed(1)}% -> ${d.verdict}`);
    assert.equal(d.verdict, answer);
  }
  const foreseen = json(join(records, 'foresee-together.json'));
  console.log(`foreseen without the segments: ${foreseen.expected.toFixed(1)} by chance, ${foreseen.together.toFixed(1)} together`);
  console.log('artificial nuclei: ok');
}
