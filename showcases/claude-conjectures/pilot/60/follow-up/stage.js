// Package the exact control scripts with the Plugin. Every run gets a new directory.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, isAbsolute } from 'node:path';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

export async function execute(scratch, stage, scripts, files) {
  if (!isAbsolute(scratch) || !/^[a-z0-9-]+$/.test(stage) || !files?.length) throw Error('Unknown control');
  const dir=join(scratch,stage);
  await mkdir(dir);
  for (const [file,code] of Object.entries(scripts)) {
    if (!/^[\w.-]+\.py$/.test(file)) throw Error('Invalid script');
    await writeFile(join(dir,file),code,{flag:'wx'});
  }
  for (const file of files) {
    if (!Object.hasOwn(scripts,file)) throw Error('Missing program');
    const result=await promisify(execFile)('/usr/bin/python3',['-I',file],{cwd:dir,timeout:stage==='models'?9000000:6500000,maxBuffer:2**21});
    await writeFile(join(dir,file+'.log'),result.stdout+result.stderr);
  }
  const content=await readFile(join(dir,'index.json'),'utf8');
  return {record:{fileName:stage+'.json',content}};
}
