export function rc(seq) {
  const bases = { A:'T', C:'G', G:'C', T:'A' };
  let s = '';
  for (let i=seq.length-1; i>=0; i--) s += bases[seq[i]] || 'N';
  return s;
}

export function informative(s) {
  if (/[^ACGT]/.test(s)) return false;
  const counts = [0,0,0,0];
  for (let i=0; i<s.length; i++) counts[(s.charCodeAt(i) >> 1) & 3]++;
  return counts.filter(Boolean).length >= 3 && Math.max(...counts)*4 <= s.length*3;
}

// Local alignment on the parent only. Store paired ranges, never a base change.
function stem(seq, a, b) {
  const p = seq.slice(a.x,a.y), q = rc(seq.slice(b.x,b.y));
  const w = q.length + 1;
  const s = new Int32Array((p.length + 1) * w);
  const trace = new Uint8Array(s.length);
  let best = 0;
  for (let i=1; i<=p.length; i++) {
    for (let j=1; j<=q.length; j++) {
      const k = i*w + j;
      const eq = p[i-1] === q[j-1] && p[i-1] !== 'N';
      const d = s[k-w-1] + (eq ? 2 : -2), u = s[k-w]-3, l = s[k-1]-3;
      s[k] = Math.max(0,d,u,l);
      trace[k] = !s[k] ? 0 : s[k] === d ? (eq ? 1 : 2) : s[k] === u ? 3 : 4;
      if (s[k] > s[best]) best = k;
    }
  }
  let k = best, matches = 0, span = 0;
  while (trace[k]) {
    const move = trace[k];
    if (move === 1) matches++;
    span++;
    k -= move <= 2 ? w+1 : move === 3 ? w : 1;
  }
  if (matches < 35 || 10*matches < 7*span) return;
  return [[a.x + Math.floor(k/w),a.x + Math.floor(best/w)], [b.y - best%w,b.y - k%w]];
}

export function aluPairs(t) {
  if (t.pairs) return t.pairs;
  t.pairs = [];
  for (const a of t.alus) for (const b of t.alus) {
    if (a.reverse === b.reverse || b.x-a.y < 3 || b.x-a.y >= 3000) continue;
    const pair = stem(t.seq,a,b);
    if (pair) t.pairs.push(pair);
  }
  return t.pairs;
}

// Secondary screen. An 8-base seed at i pairs with j, with opposite orientation.
// The remaining 42 bases can be distributed on either side of that seed.
export function* broadPairs(seq) {
  const rev = rc(seq), n = seq.length;
  const seeds = new Map(), tested = new Set();
  for (let j=n-8; j>=0; j--) {
    const key = rev.slice(n-j-8,n-j);
    if (!seeds.has(key)) seeds.set(key,[]);
    seeds.get(key).push(j);
  }
  for (let i=0; i<=n-8; i++) {
    const hits = seeds.get(seq.slice(i,i+8));
    if (!hits) continue;
    for (const j of hits) {
      if (j-i < 11) break;
      if (j-i > 3091) continue;
      for (let d=0; d<=42; d++) {
        const a = i-d, b = j-42+d;
        if (a<0 || b+50>n || b-a<53 || b-a>=3050) continue;
        const key = a*n + b;
        if (tested.has(key)) continue;
        tested.add(key);
        let same = 0;
        for (let k=0; k<50 && k-same<=10; k++)
          if (seq[a+k] === rev[n-b-50+k] && seq[a+k] !== 'N') same++;
        if (same >= 40 && informative(seq.slice(a,a+50)) && informative(seq.slice(b,b+50)))
          yield [[a,a+50],[b,b+50]];
      }
    }
  }
}

function carried([x,y], seq, copy, offset) {
  const anchors = [];
  for (let p=x; p<=y-12; p++) {
    const seed = seq.slice(p,p+12);
    if (!informative(seed)) continue;
    const expected = p + offset;
    let q = copy.indexOf(seed, Math.max(0,expected-25));
    while (q >= 0 && q <= expected+25) {
      if (anchors.some(a => p-a.p >= 23 && q-a.q >= 23 && a.seed !== seed)) return true;
      anchors.push({ p, q, seed });
      q = copy.indexOf(seed,q+1);
    }
  }
  return false;
}

export function coverage(pairs, seq, copy, offsets) {
  let maximum = -1;
  for (const pair of pairs) {
    maximum = Math.max(maximum,0);
    for (const offset of offsets) {
      const score = pair.filter(arm => carried(arm,seq,copy,offset)).length;
      if (score === 2) return 2;
      maximum = Math.max(score,maximum);
    }
  }
  return maximum;
}
