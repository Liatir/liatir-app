import { definePlugin, field, output } from '@liatir/api';
import { execute } from '../../follow-up/stage.js';
import programs from './controls.json' with { type: 'json' };

const inputs = {
  scratch: field.string({label:'Evidence folder', required:true}),
  stage: field.string({label:'Analysis step', required:true})
};
const outputs = {record:output.file({label:'Checked small RNA result',ext:['json']})};
const library = ['trimming.py','placement.py','independent.py'];
const steps = new Map([
  ['c3-lock',['prepare.py','validate.py']],
  ['c3-dry',['artificial.py']],
  ['c3-first',library],
  ['c3-second',library],
  ['c3-agreement',['agreement.py']]
]);
export default definePlugin({inputs,outputs}).main(async ({input:{scratch,stage}})=>
  execute(scratch,stage,programs,steps.get(stage)));
