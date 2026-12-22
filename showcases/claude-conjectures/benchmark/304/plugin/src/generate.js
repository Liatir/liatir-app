// Generate only artificial strings. The answer key stays with the scoring harness.
import { rc } from './frozen/pairing.js';

export const classes = ['full','partial','isolated','genomic','block','tie'];
export const conditions = ['unchanged','dispersed','central','boundary','mirrored','balanced','other','gap'];

function randomSource(seed) {
  let state = seed;
  return n => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return Math.floor(state*n/4294967296);
  };
}
function shuffle(a,random) {
  for (let i=a.length-1;i>0;i--) {
    const j = random(i+1);
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
function balanced(random, fixed = {}) {
  const pool = [...'ACGT'.repeat(40)];
  for (const base of Object.values(fixed)) pool.splice(pool.indexOf(base),1);
  shuffle(pool,random);
  return Array.from({length:160},(_,i) => fixed[i] || pool.pop()).join('');
}

function template(kind, index, random) {
  const left = index%2 === 0 || kind === 'isolated';
  const reverseRepeat = Boolean(index & 2);
  const bases = n => Array.from({length:n},() => 'ACGT'[random(4)]).join('');
  const central = 61+random(9);
  const layout = {
    dispersed:[18,138], central:[central,central+6],
    boundary:left ? [150,156] : [3,9], mirrored:[central+12,central+18]
  };
  const fixed = {};
  for (const key of Object.keys(layout)) {
    for (const p of layout[key]) {
      fixed[p] = key === 'mirrored' ? 'T' : 'A';
      fixed[p-1] = 'C';
      fixed[p+1] = 'G';
    }
  }
  const target = balanced(random,fixed);
  const first = bases(23+random(25)) + (left ? target : rc(target));
  const other = kind === 'isolated' ? balanced(random) : rc(target);
  const last = (left ? other : target) + bases(24+random(27));
  const middle = balanced(random);
  const introns = [bases(61+random(21)),bases(60+random(25))];
  const seq = first+middle+last;
  const j = first.length, k = j+middle.length;
  const offset = left ? j-160 : k;
  const start = kind === 'partial' && !left ? j : 0;
  const end = kind === 'partial' && left ? k : seq.length;
  const genomic = first+introns[0]+middle+introns[1]+last;
  const initial = kind === 'genomic' ? genomic : seq.slice(start,end);
  const origin = offset-start + (kind === 'genomic' && !left ? introns[0].length+introns[1].length : 0);
  const blockContext = [bases(24),bases(24)];
  const context = kind === 'block' ? blockContext : [bases(24),bases(24)];
  const alus = [{x:j-160,y:j,reverse:reverseRepeat}];
  if (kind!=='isolated') alus.push({x:k,y:k+160,reverse:!reverseRepeat});
  // A second plausible parent differs in the central exon, or ties by construction.
  const alt = kind === 'tie' ? seq : first+middle.slice(0,39)+bases(28)+middle.slice(67)+last;
  const parents = [seq,alt].map(s => ({seq:s,alus,exons:[
    {x:0,y:j,offset:0},{x:j+100,y:k+100,offset:j},{x:k+200,y:s.length+200,offset:k}
  ]}));
  const which = random(2);
  if (which) parents.reverse();
  const data = {parents,genomic,block:{seq,context:blockContext}};
  const deletion = Boolean(index & 4);
  const gap = Boolean(index & 2) ? 'delete' : 'insert';
  const paired = kind === 'full' || kind === 'partial';
  const arms = paired ? alus.filter(a => a.x>=start && a.y<=end).length : 0;
  return conditions.flatMap(condition => {
    const sites = condition==='balanced' ? [...layout.central,...layout.mirrored] :
      condition==='other' ? layout.central : layout[condition] || [];
    const copy = [...initial];
    for (const p of sites) copy[origin+p] = condition==='other' || target[p]==='T' ? 'C' : 'G';
    const gapAt = origin+(left ? 151 : 6);
    if (condition==='gap') {
      if (gap==='delete') copy.splice(gapAt,3);
      else copy.splice(gapAt,0,...bases(3));
    }
    const mask = copy.join('');
    return [false,true].map(flip => {
      const field = 'A'+(flip ? rc(mask) : mask);
      const event = {ref:deletion ? field : 'A',alt:deletion ? 'A' : field,
        flanks:flip ? [rc(context[1]),rc(context[0])] : [...context],...data};
      const key = {kind,index,condition,which,flip,initial,origin,sites,arms,gap,gapAt,
        template:seq,context,deletion,left,start,end,offset};
      return {event,key};
    });
  });
}

export function panel(full) {
  const random = randomSource(full ? 304202612 : 304202611);
  const cases = classes.flatMap(kind => Array.from({length:full ? 8 : 1},
    (_,n) => template(kind,n,random)).flat());
  return shuffle(cases,random);
}
