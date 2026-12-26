// What the rules asked to report beside the result, from the saved records. It decides nothing.
// usage: node beside.mjs <directory with decide.json and the counts, gzipped or not>
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { median } from '../other-lines/src/markers.js';
import { LIBRARIES } from './src/inputs.js';
import { compare, confirm, rankCorrelation } from './src/decide.js';
import { DECISION } from './src/rules.js';

const dir = process.argv[2];
const json = (name) => { const file = join(dir, `${name}.json`); return JSON.parse(existsSync(file) ? readFileSync(file) : gunzipSync(readFileSync(`${file}.gz`))); };
const { sites, sameShare, oneGenome: copies } = json('decide');
const quantile = (values, q) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(q * values.length))];
const part = (n, total) => `${n} of ${total}${total ? ` (${((100 * n) / total).toFixed(1)}%)` : ''}`;
const lines = [...new Set(sites.map((s) => s.line))];
const candidates = sites.filter((s) => s.kind === 'candidate');
const deep = (s) => s.call !== 'does not count';

console.log('\nTHE SHARE, new places');
const fresh = candidates.filter((s) => !s.read && deep(s));
for (const call of ['same share', 'between', 'settled']) console.log(`${call}: ${part(fresh.filter((s) => s.call === call).length, fresh.length)}`);
for (const s of fresh.filter((x) => x.call === 'settled')) console.log(`settled: ${s.line} ${s.contig}:${s.pos}, ${s.before.toFixed(3)} then, ${s.after.toFixed(3)} now, ${s.total} fragments`);
const out = fresh.filter((s) => s.call === 'between');
console.log(`between: ${out.filter((s) => s.ratio > 1).length} rose, ${out.filter((s) => s.ratio < 1).length} fell; ratios ${quantile(out.map((s) => s.ratio), 0).toFixed(2)}–${quantile(out.map((s) => s.ratio), 1).toFixed(2)}`);
const everywhere = new Map();
for (const s of fresh) { const key = `${s.contig}:${s.pos}`; everywhere.set(key, [...(everywhere.get(key) ?? []), s]); }
console.log(`${everywhere.size} different places; ${part([...everywhere.values()].filter((list) => list.every((s) => s.call === 'same share')).length, everywhere.size)} the same in every line where they count`);
for (const r of sameShare.new.lines) console.log(`${r.line}: ${r['same share']} same, ${r.between} between, ${r.settled} settled of ${r.counted}; middle change ${r.medianRatio?.toFixed(2)}, rank correlation ${r.correlation?.toFixed(2)}: ${r.result}`);

console.log('\nTHE SHARE, places an earlier test read');
const old = candidates.filter((s) => s.read && deep(s));
for (const call of ['same share', 'between', 'settled']) console.log(`${call}: ${part(old.filter((s) => s.call === call).length, old.length)}`);

console.log('\nWHERE A LINE LOST ONE COPY');
for (const [name, list] of [['segments', candidates.filter((s) => s.lost && deep(s))], ['ordinary differences', sites.filter((s) => s.kind === 'control' && s.lost && s.total >= 6)]]) {
  // One form left: under 2% or over 98% of the fragments
  const settled = list.filter((s) => s.after <= 0.02 || s.after >= 0.98);
  console.log(`${name}: one form left at ${part(settled.length, list.length)}, in ${new Set(list.map((s) => s.line)).size} lines`);
}
for (const [name, result] of [['new', copies.new], ['read before', copies.readBefore]]) {
  for (const r of result.lines.filter((x) => x.sites)) console.log(`${name}, ${r.line}: ${r.sites} places, ${r.lost} fragments with the segment on the lost copy, ${r.predicted.toFixed(1)} predicted by two genomes, ${r.kept} on the copy left`);
  console.log(`${name}: ratio ${result.ratio.toFixed(4)}, ${result.lines.filter((r) => r.counts).length} lines count`);
}

console.log('\nORDINARY DIFFERENCES, both copies still there');
const ordinary = sites.filter((s) => s.kind === 'control' && !s.lost && s.total >= 6);
console.log(`middle share ${median(ordinary.map((s) => s.after)).toFixed(3)}, 9 in 10 between ${quantile(ordinary.map((s) => s.after), 0.05).toFixed(2)} and ${quantile(ordinary.map((s) => s.after), 0.95).toFixed(2)}`);

console.log('\nONE DIAL: how the places of one sample move together, all places');
const labels = Object.keys(LIBRARIES).filter((l) => l !== 'ancestor');
const places = confirm({ sites: json('lock').sites, ancestor: json('count-ancestor').counts });
const samples = labels.map((label) => {
  const { counts } = json(`count-${label}`);    // in the order of the confirmed places
  // Distance expected from counting alone, from the ends of the segment seen in the two samples
  const ends = (c) => c.left + c.right;
  return { label, all: places.map((s, i) => ({ kind: s.kind, chance: Math.sqrt(1 / ends(s.founding) + 1 / Math.max(1, ends(counts[i]))), ...compare({ founding: s.founding, now: counts[i] }) })).filter((s) => s.kind === 'candidate' && deep(s)) };
});
for (const { label, all } of samples) {
  if (all.length < DECISION.lineSites) { console.log(`${label}: ${all.length} places, too few`); continue; }
  const ratios = all.map((s) => s.ratio);
  const dial = median(ratios);
  const typical = (values) => `${(100 * Math.expm1(median(values))).toFixed(0)}%`;
  const [away, chance] = [typical(all.filter((s) => s.ratio).map((s) => Math.abs(Math.log(s.ratio / dial)))), typical(all.map((s) => 0.6745 * s.chance))];
  console.log(`${label}: ${all.length} places, dial ${dial.toFixed(2)}, middle half ${quantile(ratios, 0.25).toFixed(2)}–${quantile(ratios, 0.75).toFixed(2)}, within 2.5 times of the dial ${part(ratios.filter((r) => r >= dial / DECISION.near && r <= DECISION.near * dial).length, all.length)}, typical distance from the dial ${away}, from counting alone ${chance}, rank correlation ${rankCorrelation(all.map((s) => s.before), all.map((s) => s.after)).toFixed(2)}`);
}
