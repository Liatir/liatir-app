import { add, scan, check } from './read.js';

// Half-open blocks. Test whole 100-base windows, without interpolation over gaps.
async function map(path, windows) {
  const targets = new Map();
  for (const w of windows) {
    w.hits = [];
    add(targets, w.chrom, w);
  }
  for (const list of targets.values()) list.sort((a,b) => a.x - b.x);
  let chr, size, strand, x, y, list, index;
  await scan(path, line => {
    const f = line.split(' ');
    if (f[0] === 'chain') {
      check(f[4] === '+', 'Unexpected map orientation');
      list = targets.get(f[2]);
      x = +f[5];
      chr = f[7];
      size = +f[8];
      strand = f[9];
      y = +f[10];
      index = 0;
      return;
    }
    if (!list) return;
    const [n,dx,dy] = line.split(/\s+/).map(Number);
    check(n > 0, 'Unexpected map block');
    while (index < list.length && list[index].x < x + n) {
      const w = list[index++];
      if (w.x < x || w.x + 100 > x + n) continue;
      const start = y + w.x - x;
      w.hits.push({ chrom: chr, x: strand === '+' ? start : size - start - 100, strand });
    }
    x += n + dx;
    y += n + dy;
  });
}

export async function flanks(input, rows) {
  const windows = rows.flatMap(r => {
    r.left = { chrom:r.chrom, x:r.start - 100 };
    r.right = { chrom:r.chrom, x:r.end };
    return [r.left, r.right];
  });
  await map(input.forward, windows);
  const unique = windows.filter(w => w.hits.length === 1);
  await map(input.reverse, unique.map(w => w.hits[0]));
  for (const w of unique) {
    const target = w.hits[0], back = target.hits[0];
    if (target.hits.length === 1 && back.chrom === w.chrom && back.x === w.x && back.strand === target.strand)
      w.target = target;
  }
  const spans = new Map();
  for (const r of rows) {
    const a = r.left.target, b = r.right.target;
    if (!a || !b || a.chrom !== b.chrom || a.strand !== b.strand) continue;
    const [l,h] = a.strand === '+' ? [a,b] : [b,a];
    if (l.x >= h.x) continue;
    r.gap = h.x - l.x - 100;
    r.span = { chrom:l.chrom, x:l.x, y:h.x + 100 };
    add(spans, l.chrom, r);
  }
  await scan(input.blocks, line => {
    const [,chrom,start,end] = line.split('\t',4);
    for (const r of spans.get(chrom) || []) {
      if (r.span.x < +end && r.span.y > +start) r.dup = true;
    }
  });
  return spans;
}
