import { definePlugin, field, output } from '@liatir/api';
import { execute } from '../../follow-up/stage.js';
import scripts from './controls.json' with { type: 'json' };

const inputs={
  scratch:field.string({label:'Control evidence directory',required:true}),
  stage:field.string({label:'Control stage',required:true})
};
const outputs={record:output.file({label:'Control evidence',ext:['json']})};
export default definePlugin({inputs,outputs}).main(async ({input:{scratch,stage}})=>{
  if (/^v6-(0[0-5]\d|060)$/.test(stage)) return execute(scratch,stage,scripts,['serial.py','recount-serial.py']);
  if (['assembly-files','element-files','relative-files'].includes(stage)) return execute(scratch,stage,scripts,['materials.py']);
  if (['domains','mobile-map','external-map'].includes(stage)||/^relative-[0-3]$/.test(stage)) return execute(scratch,stage,scripts,['search.py']);
  const steps={'time-existing':['timing.py','verify-timing.py'],'time-mixed':['timing.py','verify-timing.py'],'audit-ledger':['audit-ledger.py'],'resume-check':['resume-check.py'],grading:['grade.py'],'verify-grades':['verify-grades.py'],reveal:['reveal.py'],'shape-self':['shapes.py'],forming:['forms.py'],shapes:['shapes.py'],features:['features.py'],aliases:['aliases.py'],lock:['lock.py'],outgroups:['outgroups.py'],profiles:['profiles.py'],anonymous:['anonymous.py'],seeds:['seeds.py'],access:['access.py'],refseq:['refseq.py','verify.py'],locus:['locus.py'], 'check-locus':['check-locus.py'], catalogue:['catalogue.py','recount-catalogue.py'], models:['models.py']};
  return execute(scratch,stage,scripts,steps[stage]);
});
