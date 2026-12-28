import { definePlugin, field, output } from '@liatir/api';
import { promises as fs } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { isDeepStrictEqual } from 'node:util';
import { fetchOne } from './inputs.js';
import { confirm } from '../../single-eggs/src/decide.js';

import { recountShort } from './recount-short.js';
import { execute } from '../../follow-up/stage.js';
import controls from './controls.json' with { type: 'json' };

const inputs = {
  stage:field.string({ label:'Stage (fetch or check)', required:true }),
  scratch:field.string({ label:'Study directory', required:true }),
  filename:field.string({ label:'Locked input for fetch' }),
  publication:field.string({ label:'Published single-eggs results directory' })
};
const outputs = { record:output.file({label:'Stage evidence',ext:['json']}) };
const key=s=>[s.contig,s.pos,s.end,s.len,s.kind,s.type].join('|');
// The deposited file omits sequence and read words. Require every field that actually was deposited.
function archivedEqual(a,b) {
  if (Array.isArray(a)) return Array.isArray(b)&&b.length===a.length&&a.every((v,i)=>archivedEqual(v,b[i]));
  if (a&&typeof a==='object') return b!=null&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&archivedEqual(a[k],b[k]));
  return isDeepStrictEqual(a,b);
}
const same=(a,b)=>a.length===b.length && a.every((k,i)=>k===b[i]);

async function check(dir, publication) {
  const read=async n=>JSON.parse(await fs.readFile(join(dir,'single-eggs',n+'.json'),'utf8'));
  const published=async n=>JSON.parse(gunzipSync(await fs.readFile(join(publication,n+'.json.gz'))));
  const lock=await read('lock'), count=await read('count-ancestor'), live=await read('confirm');
  const original=await published('lock'), oldCounts=await published('count-ancestor');
  for (const r of [lock,count,live,original,oldCounts]) if (r.synthetic) throw Error('Artificial records');
  if (lock.sites.length!==count.counts.length || original.sites.length!==oldCounts.counts.length) throw Error('Missing counts');
  const expected=confirm({sites:original.sites,ancestor:oldCounts.counts}).map(key).sort();
  const actual=live.sites.map(key).sort();
  // Independent of the single-eggs confirmation helper, use integer arithmetic on raw fragment counts.
  const recounted=lock.sites.filter((s,i)=>{
    const {joined:j,left:l,right:r,retained:k}=count.counts[i];
    const total=2*j+l+r;
    return j>=3 && k>=3 && l>=2 && r>=2 && 50*Math.min(2*j,l+r)>=total && (s.kind==='control'||4*(l+r)<=total);
  }).map(key).sort();
  const candidates=live.sites.filter(s=>s.kind==='candidate').length;
  const controls=live.sites.filter(s=>s.kind==='control').length;
  const unique=new Set(actual).size===actual.length;
  const identity=same(expected,actual), independent=same(actual,recounted);
  const locked=archivedEqual(original.sites,lock.sites);
  const fragments=archivedEqual(oldCounts.counts,count.counts);
  const sequences=live.sites.every(s=>typeof s.segment==='string'&&s.segment.length>0);
  const guard=archivedEqual({x:1},{x:1,more:2})&&!archivedEqual({x:1},{x:2})&&!archivedEqual([1,2],[1]);
  return {candidates,controls,unique,identity,independent,locked,fragments,sequences,guard,
    pass:locked&&fragments&&sequences&&guard&&identity&&independent&&unique&&candidates===543&&controls===600};
}

export default definePlugin({inputs,outputs}).main(async ({input})=>{
  if (!isAbsolute(input.scratch)) throw Error('Absolute working directory required');
  const {stage,scratch,filename,publication}=input;
  if (['resume','resume-ebi','resume-parts'].includes(stage)) return execute(scratch,stage,controls,['resume.py']);
  if (['mask','blind-old','blind-new'].includes(stage)) return execute(scratch,stage,controls,['blind.py']);
  if (stage==='resample') return execute(scratch,stage,controls,['resample.py']);
  if (stage==='short-panel') return execute(scratch,stage,controls,['short-panel.py']);
  if (['short-one','short-two'].includes(stage)) {
    await execute(scratch,stage,controls,['short-trial.py']);
    return recountShort(scratch,stage);
  }
  if (stage==='assay') return execute(scratch,stage,controls,['fixtures.py','assay.py','check-assay.py']);
  if (stage==='prepare') return execute(scratch,stage,controls,['prepare.py','verify-prepare.py']);
  if (stage==='annotation') return execute(scratch,stage,controls,['annotation.py','verify-annotation.py']);
  let record;
  if (stage==='fetch') record=await fetchOne(join(scratch,'inputs'),filename);
  else if (stage==='check') record=await check(scratch,publication);
  else throw Error('Unknown stage');
  const fileName=(stage==='fetch'?filename:stage)+'.json';
  const content=JSON.stringify(record,null,2)+'\n';
  await fs.writeFile(join(scratch,fileName),content,{flag:'wx'});
  return {record:{fileName,content}};
});
