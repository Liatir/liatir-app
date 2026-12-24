// Side check of the README: do step 1's alignments still show two chromosome copies beside each scored site in D5C3?
// It uses no junction words, and picks markers from H3C4 and depth alone. usage: node beside.mjs <scratch>/markers/snps.tsv
import { readFileSync } from 'node:fs';
const DEPTH = [201.35, 160.92, 114.86, 131.67];   // chromosome medians: D5C3-45, D5C3-81, H3C4-68, H3C4-133
const markers = [];
for (const line of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const cells = line.split('\t');
  const pos = Number(cells[0]) - 1;
  if (cells.length < 8 || pos < 990000 || pos > 3010000) continue;
  const reads = cells.slice(4, 8).map((x) => x.split(',').map(Number));
  if (!reads.every(([a, b], i) => a + b >= 0.5 * DEPTH[i] && a + b <= 2 * DEPTH[i])) continue;
  const share = reads.map(([a, b]) => b / (a + b));
  if (share[2] >= 0.2 && share[2] <= 0.8 && share[3] >= 0.2 && share[3] <= 0.8) markers.push({ pos, rarer: share.map((s) => 100 * Math.min(s, 1 - s)) });
}
const { rows } = JSON.parse(readFileSync(new URL('results/decide.json', import.meta.url)));
console.log(['locus', 'start', 'markers', 'rarer_D5C3-45', 'rarer_D5C3-81', 'rarer_H3C4-68', 'rarer_H3C4-133'].join('\t'));
for (const r of rows) {
  const near = markers.filter((m) => m.pos >= r.pos - 2000 && m.pos <= r.end + 2000);
  console.log([r.locus, r.pos, near.length, ...DEPTH.map((_, i) => (near.reduce((t, m) => t + m.rarer[i], 0) / near.length).toFixed(2))].join('\t'));
}
