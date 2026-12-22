// New development families, independent of the earlier panel generator.
const comp = {A:'T',T:'A',C:'G',G:'C'};
const complement = s => [...s].map(x => comp[x]).join('');
const reverse = s => [...complement(s)].reverse().join('');
const steps = (d,n) => Array.from({length:n},(_,i) => d+3*i);
export const offsets = [2,15,17,60,'draw'];
export const loads = [1,2,4];

function generator(initial) {
  let x = initial;
  return n => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return Math.floor((x>>>0)*n/4294967296);
  };
}
function shuffle(values,next) {
  for (let i=values.length-1;i>0;i--) {
    const j = next(i+1);
    [values[i],values[j]] = [values[j],values[i]];
  }
  return values;
}
function family(id,next) {
  const bases = n => Array.from({length:n},() => 'ACGT'[next(4)]).join('');
  const n = 112+16*(id%3);
  const left = id%2===0;
  // Orient the synthetic repeat outwards from its nearest junction.
  const fixed = new Map();
  for (const d of [2,15,17,60]) for (const p of steps(d,4)) fixed.set(p,'A');
  for (const p of [...steps(86,4),...steps(3,4)]) fixed.set(p,'T');
  const pool = [...'ACGT'.repeat(n/4)];
  for (const c of fixed.values()) pool.splice(pool.indexOf(c),1);
  shuffle(pool,next);
  const arm = Array.from({length:n},(_,i) => fixed.get(i+1) || pool.pop()).join('');
  const l = bases(21+next(27)), r = bases(22+next(25));
  const first = l+[...(left ? arm : complement(arm))].reverse().join('');
  const last = (left ? complement(arm) : arm)+r;
  const mid = shuffle([...'ACGT'.repeat(28+next(10))],next).join('');
  const j = first.length, k = j+mid.length;
  const intron = bases(56+next(22));
  const genome = first+intron+mid+bases(63+next(18))+last;
  const context = [bases(23),bases(23)], background = [bases(23),bases(23)];
  const seq = first+mid+last;
  const alt = first+mid.slice(0,20)+bases(27)+mid.slice(47)+last;
  const draw = shuffle([...arm].flatMap((base,i) => base==='A' ? [i+1] : []),next);
  const parentIndex = next(2);
  const out = [];
  const baseAt = (side,d) => side ? j-d : k+d-1;
  const mutate = (s,p) => s.slice(0,p)+comp[s[p]]+s.slice(p+1);

  function emit(kind,direction='ag',load=0,offset=0) {
    const study = ['partial','fixed','equal','second','full'].includes(kind);
    const partial = kind==='partial', isolated = kind==='isolated';
    const target = direction==='tc' ? complement : x => x;
    const start = partial && !left ? j : 0;
    const end = partial && left ? k : seq.length;
    const chosen = offset==='draw' ? draw.slice(0,load) : steps(offset,load);
    const sites = chosen.map(p => baseAt(left,p));
    if (kind==='equal' || kind==='second')
      sites.push(...steps(kind==='equal' ? 86 : 3,load).map(p => baseAt(!left,p)));
    const source = isolated ? first+mid+bases(last.length) : seq;
    const copy = [...source];
    for (const p of sites) {
      if (copy[p]!=='A') throw new Error();
      copy[p]='G';
    }
    let text = copy.slice(start,end).join('');
    let rival = isolated ? alt.slice(0,k)+source.slice(k) : alt;
    if (kind==='genomic') text=genome;
    if (kind==='fragment') text=first+intron+mid;
    if (kind==='tie') rival=seq;
    if (kind==='near' || kind==='displaced') rival=mutate(seq,j+37);
    if (kind==='displaced') text=rival;
    const flanks = kind==='block' ? context :
      kind==='eroded' ? [mutate(context[0],8),context[1]] : background;
    const parents = [source,rival].map(s => ({
      seq:target(s), exons:[{x:0,y:j,offset:0},{x:j+100,y:k+100,offset:j},
        {x:k+200,y:seq.length+200,offset:k}],
      alus:[{x:j-n,y:j,reverse:false},...isolated ? [] : [{x:k,y:k+n,reverse:true}]]
    }));
    if (parentIndex) parents.reverse();
    const event = {parents,genomic:target(isolated ? genome.slice(0,-last.length)+source.slice(k) : genome),flanks:flanks.map(target),
      block:{seq:target(source),context:context.map(target)}};
    const key = {kind,direction,load,offset,id,study,parentIndex,left,n,j,k,
      original:target(source.slice(start,end)),start,arms:partial ? 1 : 2};
    out.push({event,key,text:target(text)});
  }
  for (const direction of ['ag','tc']) {
    emit('partial',direction);
    emit('full',direction);
    for (const load of loads) for (const offset of offsets)
      for (const kind of ['partial','fixed','equal','second']) emit(kind,direction,load,offset);
  }
  for (const kind of ['genomic','fragment','block','eroded','tie','near','displaced','isolated'])
    emit(kind);
  return out;
}

export function cases(full) {
  const next=generator(full ? 3042201 : 3042200);
  const rows=Array.from({length:full ? 12 : 2},(_,id) => family(id,next)).flat();
  return shuffle(rows,next);
}

export function present(row,flip) {
  const {key,event,text}=row;
  const field='A'+(flip ? reverse(text) : text);
  const del=Boolean(key.id & 2);
  const flanks=flip ? event.flanks.map(reverse).reverse() : [...event.flanks];
  return {...event,ref:del ? field : 'A',alt:del ? 'A' : field,flanks};
}
