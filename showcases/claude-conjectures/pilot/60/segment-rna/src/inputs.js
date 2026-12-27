import { createHash } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { REFERENCE, LONG_READS, LIBRARIES } from '../../two-forms/src/inputs.js';

const ftp = 'https://ftp.sra.ebi.ac.uk/vol1/fastq/';
const ncbi = 'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/021/613/535/GCA_021613535.1_ASM2161353v1/';
const inputs = [
  [LONG_READS,ftp+'SRR356/056/SRR35653256/'],
  [REFERENCE,ncbi],
  [{name:'GCA_021613535.1_ASM2161353v1_genomic.gff.gz',md5:'4483f8dd6ac3efc2dbabe6dac721a6ba'},ncbi],
  ...[LIBRARIES.ancestor.r1,LIBRARIES.ancestor.r2].map(f=>[f,ftp+'SRR133/029/SRR13348929/'])
];

export async function fetchOne(dir, id) {
  const item = inputs.find(([f]) => f.name===id);
  if (!item) throw Error('Only the locked DNA files and gene annotation are allowed');
  const [file,base] = item;
  const url=base+file.name;
  const path=join(dir,file.name);
  const started = Date.now();
  await fs.mkdir(dir,{ recursive:true });
  const result = await promisify(execFile)('aria2c',['-x','6','-s','6','-k','16M','-c','--summary-interval=0',
    '--console-log-level=warn','--auto-file-renaming=false','--max-tries=4','--retry-wait=5',
    '--dir',dir,'--out',file.name,url],{timeout:4200000});
  const md5=createHash('md5'), sha=createHash('sha256');
  const {size}=await fs.stat(path);
  for await (const buf of createReadStream(path)) { md5.update(buf); sha.update(buf); }
  const record={ url, size, md5:md5.digest('hex'), sha256:sha.digest('hex'), seconds:(Date.now()-started)/1000,
    download:result.stdout, warnings:result.stderr };
  if ((file.bytes && size!==file.bytes) || record.md5!==file.md5) throw Error('Archive mismatch '+JSON.stringify(record));
  return record;
}
