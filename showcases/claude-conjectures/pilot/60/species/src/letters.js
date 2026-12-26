const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A' };
export const reverse = (text) => { let out = ''; for (let i = text.length - 1; i >= 0; i--) out += PAIR[text[i]] ?? 'N'; return out; };

/** Align two texts from end to end: equal letters, changed letters and gaps. */
export function align(a, b) {
  const width = b.length + 1;
  const from = new Uint8Array((a.length + 1) * width);       // 1 both letters, 2 a letter of a alone, 3 a letter of b alone
  let above = Int32Array.from({ length: width }, (_, j) => -2 * j);
  from.fill(3, 1, width);
  for (let i = 1; i <= a.length; i++) {
    const row = new Int32Array(width);
    row[0] = -2 * i;
    from[i * width] = 2;
    for (let j = 1; j < width; j++) {
      const both = above[j - 1] + (a[i - 1] === b[j - 1] ? 1 : -1);
      const [up, left] = [above[j] - 2, row[j - 1] - 2];
      row[j] = Math.max(both, up, left);
      from[i * width + j] = row[j] === both ? 1 : row[j] === up ? 2 : 3;
    }
    above = row;
  }
  let [i, j, equal, changed, gaps] = [a.length, b.length, 0, 0, 0];
  while (i || j) {
    const step = from[i * width + j];
    if (step === 1) { if (a[i - 1] === b[j - 1]) equal++; else changed++; i--; j--; } else { gaps++; if (step === 2) i--; else j--; }
  }
  return { equal, changed, gaps, same: equal / Math.max(1, equal + changed + gaps) };
}
