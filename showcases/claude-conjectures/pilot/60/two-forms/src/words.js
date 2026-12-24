/** Exact fixed-length words, found in either strand of a sequence held as bytes. */
const CODE = new Uint8Array(256).fill(4);
for (const [i, base] of ['A', 'C', 'G', 'T'].entries()) { CODE[base.charCodeAt(0)] = i; CODE[base.toLowerCase().charCodeAt(0)] = i; }
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A' };

export const reverseComplement = (word) => {
  let out = '';
  for (let i = word.length - 1; i >= 0; i--) out += PAIR[word[i]] ?? 'N';
  return out;
};

/** One spelling for a word and its reverse complement. */
export const canonical = (word) => { const rc = reverseComplement(word); return word < rc ? word : rc; };

/** Distinct canonical words of an upper-case string, skipping words with unknown letters. */
export function wordsOf(text, k) {
  const words = new Set();
  for (let i = 0; i + k <= text.length; i++) {
    const word = text.slice(i, i + k);
    if (!/[^ACGT]/.test(word)) words.add(canonical(word));
  }
  return words;
}

export class WordIndex {
  /** @param words canonical words, each of length k (at least 16) */
  constructor(words, k) {
    this.k = k;
    this.words = [...words];
    this.ids = new Map();
    // A bit table over the last 16 letters rejects almost every position without building a string.
    this.filter = new Uint8Array(1 << 21);
    this.words.forEach((word, id) => {
      for (const spelling of [word, reverseComplement(word)]) {
        this.ids.set(spelling, id);
        let h = 0;
        for (let i = k - 16; i < k; i++) h = ((h << 2) | CODE[spelling.charCodeAt(i)]) >>> 0;
        const slot = Math.imul(h, 0x9e3779b1) >>> 8;
        this.filter[slot >>> 3] |= 1 << (slot & 7);
      }
    });
  }

  /** Call hit(wordId) for each indexed word in buffer[from, to). */
  scan(buffer, from, to, hit) {
    const { k, filter, ids } = this;
    let h = 0;
    let run = 0;
    for (let i = from; i < to; i++) {
      const code = CODE[buffer[i]];
      if (code === 4) { run = 0; continue; }
      h = ((h << 2) | code) >>> 0;
      if (++run < k) continue;
      const slot = Math.imul(h, 0x9e3779b1) >>> 8;
      if (!(filter[slot >>> 3] & (1 << (slot & 7)))) continue;
      const id = ids.get(buffer.latin1Slice(i - k + 1, i + 1));
      if (id !== undefined) hit(id);
    }
  }
}
