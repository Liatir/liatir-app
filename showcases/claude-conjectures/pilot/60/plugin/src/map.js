import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { REFERENCE, LIBRARIES } from './inputs.js';
import { Guard, checkFile, gunzipTo, exists, runTool } from './tools.js';

/**
 * Decompress and index the reference once per working directory. `ready.json` is written last,
 * so an interrupted preparation is redone rather than trusted.
 */
export async function prepareReference(Liatir, referencePath, scratch, steps) {
  const dir = join(scratch, 'ref');
  const fasta = join(dir, 'GCA_021613535.1.fa');
  const ready = join(dir, 'ready.json');
  const source = await checkFile(referencePath, REFERENCE);
  if (await exists(ready)) return { fasta, ...JSON.parse(await fs.readFile(ready, 'utf8')), reused: true };

  await fs.mkdir(dir, { recursive: true });
  const fastaSha256 = await gunzipTo(referencePath, fasta);
  steps.push((await runTool(Liatir, 'samtools', ['faidx', fasta], { label: '60 reference index' })).record);
  steps.push((await runTool(Liatir, 'bwa', ['index', fasta], { label: '60 BWA index' })).record);
  const fai = (await fs.readFile(`${fasta}.fai`, 'utf8')).trim().split('\n')
    .map((line) => { const [name, length] = line.split('\t'); return { name, length: Number(length) }; });
  const record = { source, fastaSha256, contigs: fai };
  await fs.writeFile(ready, JSON.stringify(record, null, 2) + '\n');
  return { fasta, ...record, reused: false };
}

/** Align one paired library, mark duplicates and report mapping and per-contig coverage. */
export async function mapLibrary(Liatir, input) {
  const lib = LIBRARIES[input.label];
  if (!lib) throw new Guard(`Unknown library label ${input.label}`);
  if (!input.readsR1 || !input.readsR2) throw new Guard('The map stage needs readsR1 and readsR2');
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const steps = [];
  const files = [await checkFile(input.readsR1, lib.r1), await checkFile(input.readsR2, lib.r2)];
  const ref = await prepareReference(Liatir, input.reference, input.scratch, steps);

  const dir = join(input.scratch, 'bam');
  await fs.mkdir(dir, { recursive: true });
  const base = join(dir, input.label);
  const bam = `${base}.bam`;
  const group = `@RG\\tID:${input.label}\\tSM:${input.label}\\tLB:${lib.run}\\tPL:ILLUMINA`;
  const run = async (cmd, args, label) => {
    const result = await runTool(Liatir, cmd, args, { label: `60 ${input.label} ${label}` });
    steps.push(result.record);
    return result;
  };

  const aligned = await run('bwa', ['mem', '-t', threads, '-R', group, '-o', `${base}.sam`, ref.fasta, input.readsR1, input.readsR2], 'align');
  // Pairs leave bwa adjacent, which is the order fixmate needs before sorting by position.
  await run('samtools', ['fixmate', '-@', threads, '-m', '-O', 'bam,level=1', `${base}.sam`, `${base}.fixmate.bam`], 'mate tags');
  await fs.rm(`${base}.sam`);
  await run('samtools', ['sort', '-@', threads, '-m', '600M', '-T', `${base}.tmp`, '-O', 'bam,level=1', '-o', `${base}.sorted.bam`, `${base}.fixmate.bam`], 'sort');
  await fs.rm(`${base}.fixmate.bam`);
  await run('samtools', ['markdup', '-@', threads, '-f', `${base}.markdup.txt`, `${base}.sorted.bam`, bam], 'duplicates');
  await fs.rm(`${base}.sorted.bam`);
  await run('samtools', ['index', '-@', threads, bam], 'index');
  const flagstat = JSON.parse((await run('samtools', ['flagstat', '-@', threads, '-O', 'json', bam], 'flagstat')).stdout.join('\n'));
  const coverage = (await run('samtools', ['coverage', bam], 'coverage')).stdout.filter((line) => line.trim());
  const version = (await run('samtools', ['--version'], 'version')).stdout.slice(0, 2);
  const bwaVersion = aligned.stderr.find((line) => line.startsWith('[main] Version:')) ?? null;

  const summary = {
    stage: 'map', library: input.label, run: lib.run, line: lib.line, generation: lib.generation,
    inputs: files, reference: { source: ref.source, fastaSha256: ref.fastaSha256, reused: ref.reused },
    bam: { path: bam, bytes: (await fs.stat(bam)).size },
    duplicates: (await fs.readFile(`${base}.markdup.txt`, 'utf8')).trim().split('\n'),
    flagstat, tools: { bwa: bwaVersion, samtools: version }, steps
  };
  return { summary, table: coverage.join('\n') + '\n' };
}
