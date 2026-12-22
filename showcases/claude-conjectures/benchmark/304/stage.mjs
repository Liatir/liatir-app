// Stage only reviewed source files in a private build copy. No study data.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../..',import.meta.url));
const dest = join(process.argv[2],'src','frozen');
mkdirSync(dest,{recursive:true});
const load = path => readFileSync(join(root,path),'utf8').replaceAll('\r\n','\n');
const env = JSON.parse(load('validation/304-structure/environment.json'));
const digest = s => createHash('sha256').update(s).digest('hex');
for (const name of ['maps','models','pairing','pins','read','review']) {
  const relative = 'plugin/src/'+name+'.js';
  const s = load('structure/304/'+relative);
  if (digest(s) !== env.sources_sha256[relative]) throw new Error('Baseline source mismatch');
  writeFileSync(join(dest,name+'.js'),s+(name === 'review' ? '\nexport { evidence };\n' : ''));
}
const control = load('validation/304-structure/positive.json');
if (digest(control) !== JSON.parse(load('validation/304-structure/runs.json'))
  .find(r => r.case === 'positive').countsSha256) throw new Error('Control report mismatch');
writeFileSync(join(dest,'control.js'),'export const expected = '+control.trim()+';\n');
