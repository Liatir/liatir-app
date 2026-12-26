/**
 * Every word of 25 letters of a genome with its place. A JavaScript Map holds about 16 million entries, a genome has
 * 100 million words, so the table is made of plain number arrays. A word and its reverse are one entry.
 */
export const K = 25;
const LOW = 2 ** 26;                         // 13 letters below, 12 above: 50 bits fit exactly in one double
const [LOW_MASK, HIGH_MASK] = [LOW - 1, 2 ** 24 - 1];
const CODE = new Uint8Array(256).fill(4);
for (const [i, base] of ['A', 'C', 'G', 'T'].entries()) { CODE[base.charCodeAt(0)] = i; CODE[base.toLowerCase().charCodeAt(0)] = i; }

export class Places {
  /** @param bits the table holds 2^bits entries; keep it at most half full */
  constructor(bits) {
    this.shift = 32 - bits;
    this.mask = 2 ** bits - 1;
    this.keys = new Float64Array(2 ** bits);      // word + 1, 0 is empty
    this.places = new Int32Array(2 ** bits);      // place + 1, negative on the other strand, 0 when the word names several places
  }

  /** Call use(slot, forward, start) for each word of buffer[from, to). The slot holds the word, or is the empty one where it belongs. */
  each(buffer, from, to, use) {
    const { keys, mask, shift } = this;
    let [high, low, backHigh, backLow, run] = [0, 0, 0, 0, 0];
    for (let i = from; i < to; i++) {
      const code = CODE[buffer[i]];
      if (code === 4) { run = 0; continue; }
      high = ((high << 2) | (low >>> 24)) & HIGH_MASK;
      low = ((low << 2) | code) & LOW_MASK;
      backLow = (backLow >>> 2) | ((backHigh & 3) << 24);
      backHigh = (backHigh >>> 2) | ((3 - code) << 22);
      if (++run < K) continue;
      const forward = high < backHigh || (high === backHigh && low < backLow);
      const [h, l] = forward ? [high, low] : [backHigh, backLow];
      const key = h * LOW + l + 1;
      let slot = Math.imul(h, 0x9e3779b1) ^ Math.imul(l, 0x85ebca6b);
      slot = Math.imul(slot ^ (slot >>> 15), 0xc2b2ae35) >>> shift;
      while (keys[slot] !== 0 && keys[slot] !== key) slot = (slot + 1) & mask;
      use(slot, forward, i - K + 1, key);
    }
  }

  /** Add the words of a text whose first letter has the given place. */
  add(buffer, from, to, first) {
    const { keys, places } = this;
    this.each(buffer, from, to, (slot, forward, start, key) => {
      const place = first + start - from + 1;
      if (keys[slot] === 0) { keys[slot] = key; places[slot] = forward ? place : -place; } else places[slot] = 0;
    });
  }

  /** Call hit(place, sameStrand, start) for each word of buffer[from, to) that names one place. */
  find(buffer, from, to, hit) {
    const { keys, places } = this;
    this.each(buffer, from, to, (slot, forward, start) => {
      const place = places[slot];
      if (keys[slot] !== 0 && place !== 0) hit(Math.abs(place) - 1, forward === place > 0, start);
    });
  }
}

/** Pairs of numbers already met. Copies of one molecule made before sequencing start and end at the same letters. */
export class Seen {
  constructor(bits) { this.mask = 2 ** bits - 1; this.shift = 32 - bits; this.a = new Uint32Array(2 ** bits); this.b = new Uint32Array(2 ** bits); }

  /** True the first time a pair is given. The first number is never 0. */
  first(a, b) {
    let slot = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b);
    slot = Math.imul(slot ^ (slot >>> 15), 0xc2b2ae35) >>> this.shift;
    while (this.a[slot] !== 0) {
      if (this.a[slot] === a && this.b[slot] === b) return false;
      slot = (slot + 1) & this.mask;
    }
    this.a[slot] = a; this.b[slot] = b;
    return true;
  }
}
