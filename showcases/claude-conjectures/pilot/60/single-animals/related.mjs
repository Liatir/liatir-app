// Are two animals of one group the same clone? Animals of one clone differ between their two chromosome copies at the same letters.
// usage: node related.mjs <directory with look-*.json>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const NEAR = 3000;      // letters around a place that nearly all of its molecules cover
const dir = process.argv[2];
const animals = readdirSync(dir).filter((f) => /^look-.*\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))).map(({ animal, places }) =>
  ({ animal, group: animal.split('-')[0], at: new Map(places.filter((p) => p.markers.length).map((p) => [`${p.contig}:${p.pos}`, new Set(p.markers.filter(([pos]) => Math.abs(pos - p.pos) <= NEAR).map(([pos, a, b]) => pos + [a, b].sort().join('')))])) }));
for (const [i, one] of animals.entries()) for (const two of animals.slice(i + 1).filter((a) => a.group === one.group)) {
  let [shared, all, places] = [0, 0, 0];
  for (const [place, mine] of one.at) {
    const other = two.at.get(place);
    if (!other) continue;
    places++;
    for (const m of mine) if (other.has(m)) shared++;
    all += new Set([...mine, ...other]).size;
  }
  console.log(`${one.animal} and ${two.animal}: ${(100 * shared / Math.max(1, all)).toFixed(1)}% of differences shared, at ${places} places`);
}
