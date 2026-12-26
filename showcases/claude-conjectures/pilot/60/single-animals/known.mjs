// Does the method, without knowing the lines, find the A. vaga loci that the earlier tests confirmed in the founding culture?
// A locus is known when its two forms were seen in the long reads and again in the short reads. The new rules accept only places
// where the segment is the rarer form on both chromosome copies, so the share found is given over those.
// usage: node known.mjs [directory with sites-VAGA-a-*.json]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { both } from '../two-forms/src/verdict.js';
import { wordsOf } from '../two-forms/src/words.js';
import { LIMITS } from './src/rules.js';

const FALSE_LOCUS = 13321529;        // see ../long-molecules/README.md
const pilot = join(import.meta.dirname, '..');
const json = (path) => JSON.parse(existsSync(path) ? readFileSync(path, 'utf8') : gunzipSync(readFileSync(`${path}.gz`)).toString('utf8'));
const table = (path) => { const [head, ...rows] = readFileSync(path, 'utf8').trim().split('\n').map((l) => l.split('\t')); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, h === 'kind' ? r[i] : Number(r[i])]))); };

const known = new Map();
for (const test of ['two-forms', 'other-lines', 'one-copy']) {
  const results = join(pilot, test, 'results');
  const { qualified, loci } = json(join(results, 'sites.json'));
  const counts = test === 'two-forms' ? table(join(results, 'count-ancestor.tsv')).map((c) => ({ ...c, pos: c.start })) : json(join(results, 'count-ancestor.json')).counts;
  const seen = new Set(counts.filter((c) => c.kind === 'candidate' && both(c, false)).map((c) => c.pos));
  for (const s of loci ?? qualified) if (s.kind === 'candidate' && (test === 'two-forms' ? true : s.represents) && seen.has(s.pos)) known.set(`${s.contig ?? 'CP075497.1'}:${s.pos}`, s);
}
for (const key of known.keys()) if (key.endsWith(`:${FALSE_LOCUS}`)) known.delete(key);
const share = (t) => t.with / t.n;
const fits = [...known].filter(([, s]) => ['R', 'L'].every((c) => share(s[c]) <= LIMITS.maxRare));
console.log(`${known.size} confirmed places, ${fits.length} with the segment as the rarer form on both copies`);

const dir = process.argv[2];
if (dir) {
  const sites = readdirSync(dir).filter((f) => /^sites-VAGA-a-\d+\.json$/.test(f)).flatMap((f) => json(join(dir, f)).sites).map((s) => ({ ...s, words: wordsOf(s.segment, LIMITS.segmentWord) }));
  let found = 0;
  for (const [key, s] of fits) {
    const words = wordsOf(s.segment, LIMITS.segmentWord);
    const same = sites.filter((x) => Math.abs(x.len - s.len) <= 0.2 * s.len && [...words].filter((w) => x.words.has(w)).length >= 0.5 * words.size);
    const good = same.find((x) => x.kind === 'candidate' && !x.reasons.length);
    if (good) found++;
    else console.log(`not found: ${key}, ${s.len} letters, share ${share(s.R).toFixed(3)} and ${share(s.L).toFixed(3)}: ${same.map((x) => `${x.kind} ${x.reasons.join('; ')} ${JSON.stringify(x.tally)}`).join(' | ') || 'nothing alike'}`);
  }
  console.log(`found ${found} of ${fits.length} (${(100 * found / fits.length).toFixed(0)}%)`);
}
