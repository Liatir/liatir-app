// Before the rules are fixed: how many places and lines will count, from the depth and the markers of the lines alone.
// Nothing here has read a segment in a line. usage: node estimate.mjs <directory with confirm, regions and screen-ancestor.json>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { median } from '../other-lines/src/markers.js';
import { readBefore } from './src/inputs.js';
import { lostCopy } from './src/decide.js';
import { DECISION } from './src/rules.js';
import { forms } from '../two-forms/src/verdict.js';

const json = (name) => JSON.parse(readFileSync(join(process.argv[2], `${name}.json`), 'utf8'));
const sites = json('confirm').sites.filter((s) => s.kind === 'candidate');
const { stretches } = json('regions');
const { counts } = json('screen-ancestor');
const usual = median(Array.from({ length: counts.length / 2 }, (_, i) => counts[2 * i] + counts[2 * i + 1]));
let [lines, deep] = [0, 0];
for (const line of new Set(stretches.map((s) => s.line))) {
  const mine = stretches.filter((s) => s.line === line);
  const depth = (labels) => mine[0].libraries.filter((l) => labels.includes(l.label)).reduce((n, l) => n + l.typicalDepth, 0) / usual;
  const all = depth(mine[0].libraries.map((l) => l.label));
  let [lost, before, predicted, counted] = [0, 0, 0, 0];
  for (const site of sites) {
    const stretch = mine.find((s) => s.contig === site.contig);
    const copy = lostCopy(site, stretch);
    const ratio = copy ? depth(stretch.used) : all;
    if (!readBefore(line, site) && forms(site.founding).withSegment * ratio >= DECISION.expectedMinor) counted++;
    if (copy && readBefore(line, site)) before++;
    else if (copy) { lost++; predicted += site.founding.copies.retained[copy] * ratio; }
  }
  if (predicted >= DECISION.predictedLost) lines++;
  if (counted >= DECISION.lineSites) deep++;
  console.log(`${line}: depth ${all.toFixed(2)} of the founding culture, ${(mine.reduce((n, s) => n + s.lostLength, 0) / 1e6).toFixed(1)} million letters lost, ${lost} new places there (${before} read before), ${predicted.toFixed(1)} fragments predicted by two genomes; ${counted} new places deep enough`);
}
console.log(`first question: ${lines} lines can count, ${DECISION.lostLines} needed. Second question: ${deep} lines, ${DECISION.shareLines} needed`);
