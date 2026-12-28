// An exact vote must also survive the same-copy test when only exact molecules remain.
import { readAll } from '../../two-forms/src/reads.js';
import { molecules, findSites, readSite, thirdVersion, crossing, lookAt } from '../../single-animals/src/place.js';
import { lock } from '../../single-animals/src/decide.js';
import { LIMITS } from '../../single-animals/src/rules.js';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

function score(all, site, pair) {
  const {left,right,piece,occurrences}=pair;
  const keys=[left+right,left+piece+right];
  const specific=left.length===35 && right.length===35 && occurrences.every(n=>n===1)
    && /^[ACGT]+$/.test(keys[1]) && piece.length>=100 && piece.length<=10000;
  const seqs=new Map(all.map(m=>[m.name,m.seq.toString('latin1')]));
  const exact=[];
  for (const r of site.rows) {
    if (!['0','1'].includes(r.form) || !['A','B'].includes(r.copy)) continue;
    const seq=seqs.get(r.name);
    if (!seq) throw Error('Missing original molecule '+r.name);
    const k=Number(r.form);
    const start=seq.indexOf(keys[k]);
    if (start>=0 && start===seq.lastIndexOf(keys[k]) && !seq.includes(keys[1-k])) exact.push(r.name);
  }
  const names=new Set(exact);
  const keep=all.filter(m=>names.has(m.name));
  const result=readSite(keep,site);
  const original=new Map(site.rows.map(r=>[r.name,r]));
  const mapped={};
  let stable=true;
  const versions={};
  for (const copy of ['A','B']) {
    const rows=result.rows.filter(r=>r.copy===copy);
    const labels=new Set(rows.map(r=>original.get(r.name).copy));
    if (labels.size>1) stable=false;
    if (labels.size) mapped[copy]=[...labels][0];
    const ids=new Set(rows.map(r=>r.name));
    versions[copy]=thirdVersion(keep.filter(m=>ids.has(m.name)),site)?.found??false;
  }
  if (mapped.A && mapped.A===mapped.B) stable=false;
  const t=Object.values(result.tally);
  const support=Object.keys(result.tally).filter(copy=>{
    const v=result.tally[copy];
    return v.n>=LIMITS.minCopy && v.with>=LIMITS.minFormReads && v.with/v.n>=LIMITS.minFormShare && result.reach[copy];
  });
  const pass=specific && stable && site.kind==='candidate' && !site.reasons.length && support.length>0 &&
    !Object.values(versions).some(Boolean) && result.markers>=LIMITS.minMarkers &&
    t.every(v=>v.with<=LIMITS.maxRare*v.n && v.other<=LIMITS.maxOther*(v.other+v.n)) &&
    Math.max(result.linked.A??0,result.linked.B??0)<=LIMITS.maxLinked && result.skipped<=2*result.kept;
  return {contig:site.contig,pos:site.pos,end:site.end,kind:site.kind,exact,specific,stable,versions,pass,...result};
}

export async function joins(scratch,stage,scripts) {
  const dir=join(scratch,stage);
  await mkdir(dir);
  const run=async file=>{
    await writeFile(join(dir,file),scripts[file],{flag:'wx'});
    execFileSync('/usr/bin/python3',['-I',file],{cwd:dir,timeout:1200000});
  };
  const load=async file=>JSON.parse(await readFile(join(dir,file),'utf8'));
  const save=(file,data)=>writeFile(join(dir,file),JSON.stringify(data)+'\n');
  const power=stage.startsWith('power-');
  const sim=stage==='traps' || power;
  if (sim) await run(power?'power.py':'plants.py');
  else await run('anchors.py');
  const by=await readAll(join(dir,'reads.sam'));
  const raw=new Map([...by].map(([key,value])=>[key,molecules(value).molecules]));
  if (sim) {
    const found=[];
    if (power) {
      const {length}=await load('truth.json');
      const all=raw.get('panel');
      const probes=Array.from({length:1000},(_,i)=>lookAt(all,Math.floor(length*(i+.5)/1000)));
      const typical=probes.map(x=>x.depth).sort((a,b)=>a-b)[500];
      const usable=probes.filter(x=>x.markers.length>=10);
      const measured=usable.filter(x=>x.third);
      const third=measured.filter(x=>x.third.found).length;
      const eligible=usable.length>=500 && 2*third<=measured.length;
      await save('mask.json',{typical,informative:usable.length,third,measured:measured.length,eligible});
      if (eligible) found.push(...await findSites({all,region:{start:0,stop:length,contig:'panel'},typical,fasta:join(dir,'test.fa')}));
    } else for (const contig of await load('labels.json')) {
      const all=raw.get(contig);
      const region={contig,start:0,stop:120000};
      found.push(...await findSites({all,region,typical:80,fasta:join(dir,'test.fa')}));
    }
    await save('targets.json',found);
    await run('anchors.py');
  }
  const targets=await load('targets.json');
  const pairs=await load('anchors.json');
  const result=targets.map((site,i)=>score(crossing(raw.get(site.contig),site),site,pairs[i]));
  const selected=new Set(lock(result.filter(r=>r.pass).map(r=>({...r,reasons:[]}))).map(r=>r.contig+':'+r.pos+':'+r.end));
  for (const r of result) r.selected=r.pass && selected.has(r.contig+':'+r.pos+':'+r.end);
  await save('votes.json',result);
  await run('recount-joins.py');
  const content=await readFile(join(dir,'index.json'),'utf8');
  return {record:{fileName:stage+'.json',content}};
}
