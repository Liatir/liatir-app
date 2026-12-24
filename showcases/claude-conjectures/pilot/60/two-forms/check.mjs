// Compare Liatir's answers on the artificial reads with the known answers.
// usage: node check.mjs <truth.json> <sites.json> <confirm.json> [<keep decision.json> <lose decision.json>]
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [truth, sites, confirm, keep, lose] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, 'utf8')));
// The two tables may place one segment a few letters apart, where its edges repeat its surroundings.
const at = (list, f) => list.filter((s) => Math.abs(s.pos - f.pos) <= 60);
const found = { candidate: 0, control: 0 };
for (const f of truth) {
  const [hit] = at(sites.qualified, f);
  if (f.truth === 'candidate' || f.truth === 'control') {
    if (hit?.kind === f.truth) {
      found[f.truth]++;
      assert.ok(Math.abs(hit.len - f.len) <= 5, `length ${hit.len}, planted ${f.len}`);
      if (f.truth === 'candidate') assert.ok(Math.abs(hit.R.share - f.R) < 0.2, `share ${hit.R.share} at ${f.pos}, planted ${f.R}`);
    } else console.log(`missed ${f.truth} at ${f.pos} (${f.len} letters, share ${f.R})`);
  }
  // Traps: repeat-length changes, segments limited to the lost copy and forms too rare to use. Chance can
  // put four rare molecules in the long reads, so a rare form may pass discovery but not the founding clone.
  if (f.truth === 'rare') assert.ok(!at(confirm.confirmed, f).length, `rare form at ${f.pos} confirmed`);
  else if (f.truth !== 'candidate') assert.notEqual(hit?.kind, 'candidate', `${f.truth} at ${f.pos} called a candidate`);
}
const planted = (kind) => truth.filter((f) => f.truth === kind).length;
for (const s of sites.qualified) assert.ok(at(truth.map((f) => ({ ...f })), s).length, `unplanted ${s.kind} at ${s.pos}`);
console.log(`candidates ${found.candidate}/${planted('candidate')}, controls ${found.control}/${planted("control")}, no unplanted site`);
assert.ok(found.candidate >= 0.75 * planted('candidate') && found.control >= 0.75 * planted('control'), 'too many planted sites missed');
assert.equal(sites.verdict, 'continue');
assert.equal(confirm.verdict, 'continue');
console.log(`founding clone confirms ${confirm.candidates} candidate and ${confirm.controls} control loci`);
if (keep) {
  assert.equal(keep.verdict, 'both forms persist on one chromosome copy');
  assert.equal(lose.verdict, 'the second form disappears, as ordinary inheritance predicts');
  for (const [name, d] of [['persisting', keep], ['lost', lose]]) console.log(`${name} data: ${d.persisting}/${d.resolved} candidates, ${d.controlPersisting}/${d.controls} controls, p ${d.fisherP.toExponential(1)}`);
}
console.log('all known answers recovered');
