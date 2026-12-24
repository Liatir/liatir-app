// Side figures of the README, from results/ only. usage: node shares.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const at = (name) => new URL(`results/${name}`, import.meta.url);
const sites = JSON.parse(gunzipSync(readFileSync(at('sites.json.gz')))).qualified;
const { rows } = JSON.parse(readFileSync(at('decide.json')));
const table = (name) => { const [head, ...lines] = readFileSync(at(name), 'utf8').trim().split('\n').map((l) => l.split('\t')); return lines.map((l) => Object.fromEntries(head.map((h, i) => [h, l[i]]))); };
const ancestor = new Map(table('count-ancestor.tsv').map((r) => [`${r.start}${r.kind}`, r]));
const share = (c) => { const kept = (Number(c.left) + Number(c.right)) / 2; return 100 * kept / (kept + Number(c.joined)); };
const median = (v) => v.sort((a, b) => a - b)[v.length >> 1];
const long = (c) => 100 * c.with / (c.with + c.without);
const shares = rows.filter((r) => r.kind === 'candidate').map((r) => {
  const site = sites.find((s) => s.kind === 'candidate' && s.pos === r.pos && s.len === r.length);
  return { retained: long(site.R), lost: long(site.L), ancestor: share(ancestor.get(`${r.pos}candidate`)), ...Object.fromEntries(Object.entries(r.counts).map(([lib, c]) => [lib, share(c)])) };
});
for (const key of Object.keys(shares[0])) console.log(`segment share, median of ${shares.length} candidates, ${key}: ${median(shares.map((s) => s[key])).toFixed(1)}% (${Math.min(...shares.map((s) => s[key])).toFixed(1)}–${Math.max(...shares.map((s) => s[key])).toFixed(1)}%)`);
console.log(`candidates with a larger share in D5C3-45 than in D5C3-81: ${shares.filter((s) => s['D5C3-45'] > s['D5C3-81']).length}`);
for (const lib of ['D5C3-45', 'D5C3-81']) {
  const c = rows.filter((r) => r.kind === 'candidate').map((r) => r.counts[lib].copies.retained);
  console.log(`${lib}: segment fragments beside retained-copy markers ${c.reduce((t, x) => t + x.R, 0)}, beside lost-copy markers ${c.reduce((t, x) => t + x.L, 0)}`);
  // The form an ordinary control had on the lost copy should be gone.
  const lost = rows.filter((r) => r.kind === 'control' && !r.persists).map((r) => {
    const site = sites.find((s) => s.kind === 'control' && s.pos === r.pos && s.len === r.length); const x = r.counts[lib];
    return site.R.with > site.R.without ? [x.joined, x.retained] : [Math.min(x.left, x.right), x.joined];
  });
  console.log(`${lib}: ${lost.length} controls, lost form ${lost.reduce((t, x) => t + x[0], 0)} fragments, kept form ${lost.reduce((t, x) => t + x[1], 0)}`);
}
const flip = (t) => [...t].reverse().map((c) => ({ A: 'T', C: 'G', G: 'C', T: 'A' })[c]).join('');
for (const kind of ['candidate', 'control']) {
  const ends = sites.filter((s) => s.kind === kind).flatMap((s) => [s.segment.slice(0, 24), flip(s.segment.slice(-24))]);
  const top = Array.from({ length: 24 }, (_, i) => Math.max(...['A', 'C', 'G', 'T'].map((b) => ends.filter((e) => e[i] === b).length)) / ends.length);
  console.log(`${kind}: ${ends.length} segment ends, strongest single position ${(100 * Math.max(...top)).toFixed(0)}% one letter, positions above 45%: ${top.filter((x) => x > 0.45).length} of 24`);
}
