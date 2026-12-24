import { RULES } from './rules.js';
import { WordIndex } from '../../two-forms/src/words.js';
import { eachPair } from '../../two-forms/src/count.js';

/** Count the read pairs of a library that show each letter of every marker: a, b, a, b, ... */
export async function screenLibrary({ markers, r1, r2, expectedPairs }) {
  const uses = new Map();
  markers.forEach((m, i) => [m.wordA, m.wordB].forEach((word, side) => {
    if (!uses.has(word)) uses.set(word, []);
    uses.get(word).push(2 * i + side);
  }));
  const index = new WordIndex(uses.keys(), RULES.k);
  const slots = index.words.map((word) => uses.get(word));
  const counts = new Uint32Array(2 * markers.length);
  const found = new Set();
  const hit = (id) => { found.add(id); };
  const { pairs, letters } = await eachPair(r1, r2, expectedPairs, (a, b) => {
    index.scan(a.buffer, a.from, a.to, hit);
    index.scan(b.buffer, b.from, b.to, hit);
    if (!found.size) return;
    for (const id of found) for (const slot of slots[id]) counts[slot]++;
    found.clear();
  });
  return { pairs, letters, counts: [...counts] };
}
