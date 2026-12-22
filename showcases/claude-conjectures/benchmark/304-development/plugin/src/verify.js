// Separate construction checks. Derive counts from the represented copy, without
// using the detector's aligner, the generator's position lists or its strand code.
import { strict as assert } from 'node:assert';
const invert = s => [...s].reverse().map(c => 'TGCA'['ACGT'.indexOf(c)]).join('');
function count(s,c) { return s.split(c).length-1; }

export function verify(input,key,flip) {
  const {parentIndex,kind,n,j,k,study,original,left,direction,start,arms,load,offset}=key;
  const source=input.parents[parentIndex];
  assert(source && source.seq===input.block.seq);
  assert.equal(input.ref[0],input.alt[0]);
  assert([input.ref,input.alt].every(s => /^[ACGT]+$/.test(s)));
  assert.equal(Math.min(input.ref.length,input.alt.length),1);
  assert.equal(input.ref.length>1,Boolean(key.id & 2));
  const field=(input.ref.length>1 ? input.ref : input.alt).slice(1);
  const text=flip ? invert(field) : field;
  const l=source.seq.slice(j-n,j), r=source.seq.slice(k,k+n);
  assert.equal(invert(l)===r,kind!=='isolated');
  const sides=flip ? input.flanks.map(invert).reverse() : input.flanks;
  const mismatch=sides.join('').split('').filter((v,i) => v!==input.block.context.join('')[i]).length;
  assert.equal(mismatch===0,kind==='block');
  assert.equal(mismatch===1,kind==='eroded');
  const rival=input.parents[1-parentIndex].seq;
  assert.equal(rival===source.seq,kind==='tie');
  if (!study) {
    if (kind==='genomic') assert.equal(text,input.genomic);
    else if (kind==='fragment') assert(input.genomic.startsWith(text) && text.length<input.genomic.length);
    else if (kind==='displaced') assert.equal(text,rival);
    else assert.equal(text,source.seq);
    if (kind==='near' || kind==='displaced')
      assert.equal([...rival].filter((c,i) => c!==source.seq[i]).length,1);
    return null;
  }
  assert.equal(arms,kind==='partial' ? 1 : 2);
  assert.equal(original,arms===2 ? source.seq : left ? source.seq.slice(0,k) : source.seq.slice(j));
  assert.equal(text.length,original.length);
  assert.equal(start,arms===1 && !left ? j : 0);
  const segment=arms===2 ? l+r : left ? l : r;
  const truth={a:count(segment,'A'),t:count(segment,'T'),ag:0,tc:0};
  assert.equal(truth.a,n*arms/4);
  assert.equal(truth.a,truth.t);
  const sites=[[],[]];
  for (let i=0;i<text.length;i++) if (original[i]!==text[i]) {
    const p=start+i;
    assert.equal(original[i]+text[i],direction.toUpperCase());
    const d=p<j ? j-p : p-k+1;
    assert(d>=1 && d<=n);
    sites[Number((p<j)!==left)].push(d);
    truth[direction]++;
  }
  const expected=(from,size) => Array.from({length:size},(_,i) => from+i*3);
  assert.equal(sites[0].length,load);
  if (offset!=='draw') assert.deepEqual(sites[0].sort((a,b) => a-b),expected(offset,load));
  assert.deepEqual(sites[1].sort((a,b) => a-b),kind==='equal' ? expected(86,load) :
    kind==='second' ? expected(3,load) : []);
  return truth;
}
