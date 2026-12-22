// Build the same detector and input checks without altering their frozen sources.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../..',import.meta.url));
const dest = join(process.argv[2],'src');
const env = JSON.parse(readFileSync(join(root,'validation/304-engineering/environment.json'),'utf8'));
function pinned(name) {
  const s = readFileSync(join(root,'benchmark/304',name),'utf8').replaceAll('\r\n','\n');
  if (createHash('sha256').update(s).digest('hex')!==env.sources_sha256[name])
    throw new Error('Unrecognized engineering dependency');
  return s;
}
pinned('stage.mjs');
await import('../304/stage.mjs');
for (const name of ['detect.js','index.js'])
  writeFileSync(join(dest,name),pinned('plugin/src/'+name));
