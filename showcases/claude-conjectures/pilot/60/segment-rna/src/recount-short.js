import { createReadStream, promises as fs } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { wordsOf, reverseComplement } from '../../two-forms/src/words.js';

const lines=file=>createInterface({input:createReadStream(file),crlfDelay:Infinity});
const count=(c,k)=>{ c[k]=(c[k]??0)+1; };

// Re-evaluate only artificial spike alignments. No real library has a per-read export.
export async function recountShort(scratch,stage) {
  const panel=join(scratch,'short-panel');
  const dir=join(scratch,stage);
  const out=join(dir,'index.json');
  const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
  const [report,lock,targets]=await Promise.all([read(out),read(join(panel,'index.json')),read(join(panel,'chosen.json'))]);
  const unique=new Set((await fs.readFile(join(panel,'unique.txt'),'utf8')).trim().split('\n'));
  const bySeq=new Map();
  for (const id of lock.samples.candidate) {
    const {c,x,n}=targets[id];
    if (!bySeq.has(c)) bySeq.set(c,[]);
    bySeq.get(c).push([id,x,x+n]);
  }
  const align=new Map();
  for await (const line of lines(join(dir,'synthetic.sam'))) {
    const [q,f,c,p,,,,,,s]=line.split('\t');
    if (!/^t\d+$/.test(q)) throw Error('Unlabelled fragment');
    const i=+q.slice(1);
    if (!align.has(i)) align.set(i,[]);
    if (!(+f&4)) align.get(i).push({c,x:+p-1,reverse:Boolean(+f&16),s});
  }
  const right={}, wrong={}, classes={};
  let seen=0;
  for await (const line of lines(join(dir,'truth.tsv'))) {
    const [id,k,r,d,source,insert,rev,start,paired]=line.split('\t');
    if (id==='id') continue;
    if (+id!==seen++) throw Error('Fragment order');
    const rec=align.get(+id);
    const counter=classes[k]??={};
    if (!rec?.length) { count(counter,rec?'unmapped':'trimmed_out'); continue; }
    if (rec.length>1) { count(counter,'multiple'); continue; }
    const [{s,c,x,reverse}]=rec;
    const y=x+s.length;
    const hits=[];
    for (const [site,l,h] of bySeq.get(c)??[]) {
      if (x>=h||y<=l) continue;
      if (x<l) hits.push([site,'left']);
      if (y>h) hits.push([site,'right']);
      if (x>=l&&y<=h) hits.push([site,'interior']);
    }
    const key=[k,r,d].join('/');
    if (![...wordsOf(s,25)].some(w=>unique.has(w))) count(counter,'ambiguous');
    else if (hits.length!==1) count(counter,'outside');
    else if (hits[0][0]===source&&hits[0][1]===k&&x===+start&&reverse===Boolean(+rev)&&
             insert===(reverse?reverseComplement(s):s)) {
      count(counter,'correct');
      count(right,key);
    } else {
      count(counter,'false');
      if (k!=='matched'||+paired) count(wrong,key);
    }
  }
  function rates(obj,k) {
    return report.sizes.map(d=>Array.from({length:100},(_,i)=>obj[[k,i,d].join('/')]??0).filter(n=>n>=4).length);
  }
  if (seen!==report.planted||seen!==204000||!isDeepStrictEqual(classes,report.states)) throw Error('Class recount');
  for (const k of Object.keys(classes)) {
    if (!isDeepStrictEqual(rates(wrong,k),report.false_calls[k])) throw Error('False positives');
    if (['left','right','interior'].includes(k)) {
      const curve=rates(right,k);
      const above=report.sizes[curve.findLastIndex(n=>n<95)+1]??null;
      if (!isDeepStrictEqual(curve,report.recovery[k])||above!==report.threshold[k]) throw Error('Power recount');
    }
  }
  report.independent=true;
  const content=JSON.stringify(report,null,2)+'\n';
  await fs.writeFile(out,content);
  return {record:{fileName:stage+'.json',content}};
}
