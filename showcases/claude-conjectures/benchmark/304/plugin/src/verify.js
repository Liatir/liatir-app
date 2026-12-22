// Check construction and directional counts without calling generator helpers.
const complement = {A:'T',T:'A',C:'G',G:'C'};
const inverse = text => Array.from(text,c => complement[c]).reverse().join('');
export function requireCheck(ok) {
  if (!ok) throw new Error('Internal check failed');
}
const opportunities = (seq,base) => seq.split(base).length-1;

export function verifyTruth(event,key) {
  const {initial,origin,sites,condition,which,template,kind,index,flip} = key;
  const input = key.deletion ? event.ref : event.alt;
  const actual = flip ? inverse(input.slice(1)) : input.slice(1);
  const t = event.parents[which];
  requireCheck(t && t.seq===template && key.deletion===Boolean(index&4));
  const strands = flip ? event.flanks.map(inverse).reverse() : event.flanks;
  requireCheck(strands.every((s,i) => s===key.context[i]));
  const [j,k] = t.exons.slice(1).map(e => e.offset);
  const left = template.slice(j-160,j), right = template.slice(k,k+160);
  const ctrl = template.slice(j,k);
  requireCheck((kind==='isolated')===(inverse(left)!==right));
  const paired = kind==='full' || kind==='partial';
  const fragment = kind==='partial' ? (key.left ? template.slice(0,k) : template.slice(j)) : template;
  requireCheck(initial===(kind==='genomic' ? event.genomic : fragment));
  requireCheck(key.arms===(paired ? 1+Number(kind==='full') : 0));
  requireCheck((kind==='tie')===(event.parents[0].seq===event.parents[1].seq));
  requireCheck((kind==='block')===strands.every((s,i) => s===event.block.context[i]));
  const target = key.left ? left : right;
  requireCheck(initial.slice(origin,origin+160)===target);
  for (const zone of [target,ctrl,...(paired ? [left,right] : [])])
    for (const base of ['A','T']) requireCheck(opportunities(zone,base)===40);
  if (condition==='gap') {
    const x = key.gapAt;
    const del = key.gap==='delete';
    const longer = del ? initial : actual, shorter = del ? actual : initial;
    requireCheck(longer.slice(0,x)+longer.slice(x+3)===shorter);
    return null;
  }
  requireCheck(actual.length===initial.length);
  const diffs = [];
  for (let p=0;p<initial.length;p++) {
    if (initial[p]===actual[p]) continue;
    const site = p-origin;
    requireCheck(site>=0 && site<160 && sites.includes(site));
    const motif = initial.slice(p-1,p+2);
    requireCheck(motif==='CAG' || motif==='CTG');
    diffs.push(initial[p]+actual[p]);
  }
  const expected = {unchanged:'',dispersed:'AGAG',central:'AGAG',boundary:'AGAG',
    mirrored:'TCTC',balanced:'AGAGTCTC',other:'ACAC'};
  requireCheck(diffs.join('')===expected[condition] && sites.length===diffs.length);
  if (condition==='boundary') requireCheck(sites.every(p => key.left ? p>=144 : p<16));
  if (condition==='central' || condition==='mirrored') requireCheck(sites[1]-sites[0]===6);
  if (condition==='dispersed') requireCheck(sites[1]-sites[0]>=100);
  if (!paired) return null;
  const truth = {a:40*key.arms,ag:diffs.filter(d => d==='AG').length,
    t:40*key.arms,tc:diffs.filter(d => d==='TC').length};
  const u = {a:40,t:40,ag:0,tc:0};
  return {arms:truth,control:u};
}

export function pairedContrast(sample) {
  function rate(c) {
    requireCheck(c.a && c.t);
    return c.ag/c.a - c.tc/c.t;
  }
  return 100*(rate(sample.arms)-rate(sample.control));
}

// Aggregate independently by denominator and region instead of averaging row rates.
export function contrastCheck(samples) {
  if (!samples.length) return null;
  const denominators = new Map();
  for (const record of samples) {
    for (const [region,sign] of [['arms',1],['control',-1]]) {
      const {ag,a,tc,t} = record[region];
      requireCheck(a>0 && t>0 && ag<=a && tc<=t);
      denominators.set(a,(denominators.get(a)||0)+sign*ag);
      denominators.set(t,(denominators.get(t)||0)-sign*tc);
    }
  }
  let sum = 0;
  for (const [den,n] of denominators) sum+=n/den;
  const mean = samples.reduce((x,s) => x+pairedContrast(s),0)/samples.length;
  requireCheck(Math.abs(mean-100*sum/samples.length)<1e-10);
  return Number(mean.toFixed(9));
}
