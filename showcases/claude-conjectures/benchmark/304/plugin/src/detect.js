// Deliberately independent of the generator, answer key and condition names.
import { rc, aluPairs, coverage } from './frozen/pairing.js';
import { evidence } from './frozen/review.js';

// Fit every query letter to a contiguous region of the candidate. Terminal
// target overhangs are free. All substitutions and each gap base cost one.
function fit(query, target, trace = false) {
  const width = target.length+1;
  let prev = new Int32Array(width), curr = new Int32Array(width);
  const moves = trace ? new Uint8Array((query.length+1)*width) : null;
  for (let i=1;i<=query.length;i++) {
    curr[0] = i;
    for (let j=1;j<width;j++) {
      const diag = prev[j-1]+Number(query[i-1]!==target[j-1]);
      const above = prev[j]+1, before = curr[j-1]+1;
      const best = Math.min(diag,above,before);
      curr[j] = best;
      if (moves) moves[i*width+j] = best===diag ? 1 : best===above ? 2 : 3;
    }
    const tmp = curr;
    curr = prev;
    prev = tmp;
  }
  let end = 0;
  for (let j=1;j<width;j++) if (prev[j]<prev[end]) end=j;
  if (!trace) return prev[end];
  const positions = new Int32Array(target.length).fill(-1);
  const errors = new Int32Array(width);
  let i = query.length, j = end;
  while (i) {
    const move = j===0 ? 2 : moves[i*width+j];
    if (move===1) {
      positions[--j] = --i;
      if (target[j]!==query[i]) errors[j]++;
    } else if (move===2) {
      errors[j]++;
      i--;
    } else {
      errors[--j]++;
    }
  }
  return {positions,errors};
}

function aligned(positions,x,y) {
  let n = 0;
  for (let p=x;p<y;p++) if (positions[p]>=0) n++;
  return n;
}
function junction(t,alignment) {
  const {positions,errors} = alignment;
  return t.exons.slice(1).some(({offset:j}) => {
    let count = 0;
    for (let p=j-16;p<j+16;p++) count+=errors[p];
    return count<=3 && aligned(positions,j-16,j)>=12 && aligned(positions,j,j+16)>=12;
  });
}
function measure(seq,query,positions,regions) {
  const counts = {a:0,ag:0,t:0,tc:0};
  for (const [x,y] of regions) {
    for (let p=x;p<y;p++) {
      const q = positions[p];
      if (q<0) continue;
      if (seq[p]==='A') { counts.a++; if (query[q]==='G') counts.ag++; }
      if (seq[p]==='T') { counts.t++; if (query[q]==='C') counts.tc++; }
    }
  }
  return counts;
}

export function detect(event) {
  const {ref,alt,parents,genomic,flanks,block} = event;
  if ((ref.length===1)===(alt.length===1) || ref[0]!==alt[0] ||
      !/^[ACGT]+$/.test(ref) || !/^[ACGT]+$/.test(alt)) throw new Error('Bad representation');
  const copy = (ref.length===1 ? alt : ref).slice(1);
  const reads = [copy,rc(copy)];
  const fits = [];
  let raw = false;
  for (const [strand,q] of reads.entries()) {
    for (const [parent,t] of parents.entries()) {
      const anchors = evidence(t,q,16);
      raw ||= anchors.length>0;
      fits.push({parent,strand,anchors,distance:fit(q,t.seq)});
    }
  }
  fits.sort((a,b) => a.distance-b.distance);
  const {strand,parent,anchors,distance} = fits[0];
  const q = reads[strand], t = parents[parent];
  const matchingBlock = reads.some((read,i) => {
    const sides = i ? [rc(flanks[1]),rc(flanks[0])] : flanks;
    return sides.every((s,k) => s===block.context[k]) && fit(read,block.seq)<=distance;
  });
  if (matchingBlock) return {raw,status:'block'};
  if (reads.some(read => fit(read,genomic)<=distance)) return {raw,status:'genomic'};
  if (distance===fits[1].distance) return {raw,status:'tie'};
  if (distance>0.06*q.length) return {raw,status:'divergent'};
  const alignment = fit(q,t.seq,true);
  const pairs = aluPairs(t);
  const strict = anchors.length>0;
  const tolerant = junction(t,alignment);
  const exactArms = strict ? coverage(pairs,t.seq,q,anchors.map(a => a.offset)) : null;
  let mappedArms = -1;
  for (const pair of pairs) {
    const n = pair.filter(([x,y]) => aligned(alignment.positions,x,y)>=0.9*(y-x)).length;
    mappedArms = Math.max(mappedArms,n);
  }
  // Score in the original alphabet after alignment. No altered sequence is scored.
  const regions = pairs.flat();
  const control = [[t.exons[1].offset,t.exons[2].offset]];
  return {raw,status:'assigned',parent,strand,strict,tolerant,exactArms,mappedArms,
    arms:measure(t.seq,q,alignment.positions,regions),
    control:measure(t.seq,q,alignment.positions,control)};
}
