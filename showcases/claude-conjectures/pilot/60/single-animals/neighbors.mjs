// Are neighboring segments kept or missing together on one molecule? The rules of ../long-molecules, on the sites of the
// animal that finds them, for each chromosome copy apart. Reported beside the result, not decided.
// usage: node neighbors.mjs <directory with sites-*.json> <animal ...>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { judgePair } from '../long-molecules/src/decide.js';
import { LIMITS } from '../long-molecules/src/rules.js';
import { stratifiedP } from '../other-lines/src/decide.js';

const [dir, ...animals] = process.argv.slice(2);
for (const animal of animals) {
  const sites = readdirSync(dir).filter((f) => new RegExp(`^sites-${animal}-\\d+\\.json$`).test(f)).flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).sites)
    .filter((s) => s.kind === 'candidate' && !s.reasons.length).sort((a, b) => a.contig.localeCompare(b.contig) || a.pos - b.pos);
  const pairs = sites.slice(1).flatMap((second, i) => {
    const first = sites[i];
    if (first.contig !== second.contig || second.pos - first.end < LIMITS.minGap) return [];
    const forms = new Map(second.rows.map((r) => [r.name, r]));
    return ['A', 'B'].flatMap((copy) => {
      const rows = first.rows.filter((r) => r.copy === copy && forms.get(r.name)?.copy === copy).map((r) => ({ forms: [r.form, forms.get(r.name).form] }));
      const [one, two] = [first, second].map((s) => ({ pos: s.pos, end: s.end, R: s.tally[copy] }));
      return one.R.n && two.R.n && rows.length ? [judgePair(one, two, rows, 0, 1)] : [];
    });
  });
  const counted = pairs.filter((p) => p.counts);
  const calls = {};
  for (const { call } of counted) calls[call] = (calls[call] ?? 0) + 1;
  const sum = (key) => pairs.reduce((n, p) => n + p[key], 0);
  const p = stratifiedP(pairs.filter((x) => x.both + x.first && x.second + x.none).map((x) => ({ a: x.both, n: x.both + x.first, c: x.second, m: x.second + x.none })));
  console.log(`${animal}: ${pairs.length} neighbors, ${counted.length} with enough molecules`, calls);
  console.log(`  molecules with both segments ${sum('both')}, the first only ${sum('first')}, the second only ${sum('second')}, neither ${sum('none')}; p = ${p.toExponential(1)}`);
}
