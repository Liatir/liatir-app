import { definePlugin, field, output } from '@liatir/api';
import { join, isAbsolute } from 'node:path';
import { promises as fs } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { checkKnown } from './known.js';
import scripts from './checks.json' with { type: 'json' };

const inputs={
  scratch:field.string({label:'Working directory',required:true}),
  pilot:field.string({label:'Published study 60 directory',required:true}),
  parts:field.number({label:'Discovery parts',required:true})
};
const outputs={record:output.file({label:'Known places and independent counts',ext:['json']})};
export default definePlugin({inputs,outputs}).main(async ({input})=>{
  const {scratch,pilot,parts}=input;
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
