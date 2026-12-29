import { definePlugin, field, output } from '@liatir/api';
import { join, isAbsolute } from 'node:path';
import { promises as fs } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { joins } from './joins.js';
import { checkKnown } from './known.js';
import scripts from './checks.json' with { type: 'json' };

import { execute } from '../../follow-up/stage.js';
import controls from './controls.json' with { type: 'json' };

const inputs={
  stage:field.string({label:'Control stage'}),
  scratch:field.string({label:'Working directory',required:true}),
  pilot:field.string({label:'Published study 60 directory'}),
  parts:field.number({label:'Discovery parts'})
};
const outputs={record:output.file({label:'Known places and independent counts',ext:['json']})};
export default definePlugin({inputs,outputs}).main(async ({input})=>{
  const {scratch,pilot,parts}=input;
  const steps={receipts:['receipts.py'],'measure-assembly':['meter.py'],'measure-map':['meter.py'],'exact-audit':['recount-joins.py'],'elegans-review':['review-sample.py'],'vaga-review':['review-sample.py'],'near-case':['near.py'],near:['near.py'],specimens:['specimens.py','count-specimens.py'],pairs:['pairs.py','recover.py'], 'worm-files':['controls.py'], 'ciliate-files':['controls.py'], raw:['raw.py','recount-raw.py'],caps:['caps.py'],
    'worm-files-resume':['controls.py'],'ciliate-files-resume':['controls.py'],technical:['technical.py'],'project-recount':['technical.py']};
  if (['traps','exact'].includes(input.stage) || /^power-(20|30|40)-(low|high)$/.test(input.stage)) return joins(scratch,input.stage,controls);
  if (input.stage) return execute(scratch,input.stage,controls,steps[input.stage]);
  if (!isAbsolute(scratch)||!isAbsolute(pilot)||!Number.isInteger(parts)||parts<1) throw Error('Study inputs');
  const dir=join(scratch,'single-animals');
  const data=checkKnown(pilot,dir,parts);
  const recounted=JSON.parse(execFileSync('python3',['-I','-c',scripts.recount,pilot,dir,String(parts)],{encoding:'utf8'}));
  data.independent=isDeepStrictEqual(recounted,Object.fromEntries(data.hits.map(h=>[h.id,h.matches])));
  data.pass=data.independent&&data.pass;
  const content=JSON.stringify(data,null,2)+'\n';
  await fs.writeFile(join(scratch,'known.json'),content,{flag:'wx'});
  return {record:{fileName:'known.json',content}};
});
