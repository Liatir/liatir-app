import { RULES } from '../../two-forms/src/rules.js';
import { stateAt } from '../../two-forms/src/sites.js';
import { wordsOf } from '../../two-forms/src/words.js';
import { LIMITS } from './rules.js';

/** Letters a and b read at every marker, as the flat list that `qualify` takes. */
export function letters(reads, markers) {
  const counts = new Array(markers.length * 2).fill(0);
  let first = 0;
  for (const read of reads) {
    while (first < markers.length && markers[first].pos < read.rs) first++;
    for (let m = first, b = 0; m < markers.length && markers[m].pos < read.re; m++) {
      const { pos, a, b: other } = markers[m];
      while (b < read.blocks.length && read.blocks[b].r + read.blocks[b].n <= pos) b++;
      const block = read.blocks[b];
      if (!block) break;
      if (pos < block.r) continue;
      const base = read.seq[block.q + pos - block.r];
      if (base === a.charCodeAt(0)) counts[2 * m]++;
      else if (base === other.charCodeAt(0)) counts[2 * m + 1]++;
    }
  }
  return counts;
}

/** One molecule at one site: 1 carries the segment, 0 lacks it, x shows something else, - does not reach across. */
export function formOf(read, site, segmentWords) {
  const state = stateAt(read, site);
  if (!state) return '-';
  if (state.form === 'other') return 'x';
  if (site.type === 'I' && state.event) {
    const inserted = wordsOf(read.seq.latin1Slice(state.event.qs, state.event.qe), LIMITS.segmentWord);
    let shared = 0;
    for (const word of segmentWords) if (inserted.has(word)) shared++;
    if (shared < LIMITS.segmentWordShare * segmentWords.size) return 'x';
  }
  return (site.type === 'I') === (state.form === 'event') ? '1' : '0';
}

/** Every molecule of the kept copy that reaches across at least one site, with one character for each site in order. */
export function readMolecules(reads, sites) {
  const words = sites.map((s) => wordsOf(s.segment, LIMITS.segmentWord));
  const rows = [];
  const others = { L: 0, mixed: 0, few: 0 };
  for (const read of reads) {
    if (!sites.some((s) => read.rs <= s.pos - RULES.flank && read.re >= s.end + RULES.flank)) continue;
    if (read.copy !== 'R') { others[read.copy]++; continue; }
    rows.push({ name: read.name, start: read.rs, end: read.re, forms: sites.map((s, i) => formOf(read, s, words[i])).join('') });
  }
  return { rows, others };
}
