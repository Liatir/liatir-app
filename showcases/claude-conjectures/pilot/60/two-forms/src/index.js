import { promises as fs } from 'node:fs';
import { join, basename } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, checkFile, exists, runTool } from '../../plugin/src/tools.js';
import { prepareReference } from '../../plugin/src/map.js';
import { RULES } from './rules.js';
import { LONG_READS, LIBRARIES, SNPS_SHA256 } from './inputs.js';
import { findSites } from './sites.js';
import { countLibrary, loadSites } from './count.js';
import { confirm, decide, DESCENDANTS } from './verdict.js';

const plugin = definePlugin({
  inputs: {
    stage: field.string({ label: 'Stage: long, sites, count, confirm or decide', required: true }),
    scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
    reference: field.file({ label: 'Reference genome (long stage)', accept: ['fasta.gz'] }),
    longReads: field.file({ label: 'Long reads (long stage)', accept: ['fastq.gz'] }),
    readsR1: field.file({ label: 'Reads R1 (count stage)', accept: ['fastq.gz'] }),
    readsR2: field.file({ label: 'Reads R2 (count stage)', accept: ['fastq.gz'] }),
    label: field.string({ label: 'Library label, such as D5C3-45 (count stage)' }),
    synthetic: field.boolean({ label: 'Artificial test data: skip the published checksums', default: false }),
    threads: field.number({ label: 'Threads', default: 6 })
  },
  outputs: {
    summary: output.file({ label: 'Summary', ext: ['json'] }),
    table: output.file({ label: 'Table', ext: ['tsv'] })
  }
});

const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';
const countTable = (counts) => tsv(
  ['start', 'kind', 'locus', 'represents', 'joined', 'left', 'right', 'retained', 'conflict', 'joined_R', 'joined_L', 'retained_R', 'retained_L', 'beside_R', 'beside_L'],
  counts.map((c) => [c.pos, c.kind, c.locus, c.represents ? 1 : '', c.joined, c.left, c.right, c.retained, c.conflict,
    c.copies.joined.R, c.copies.joined.L, c.copies.retained.R, c.copies.retained.L, c.beside.R, c.beside.L]));

export default plugin.main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const dir = join(input.scratch, 'two-forms');
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const steps = [];
  const run = async (cmd, args, label) => {
    const result = await runTool(Liatir, cmd, args, { label: `60 two forms ${label}` });
    steps.push(result.record);
    return result;
  };
  const saved = (name) => join(dir, `${name}.json`);
  const load = async (name) => {
    if (!(await exists(saved(name)))) throw new Guard(`Missing ${name}; run its stage first`);
    const value = JSON.parse(await fs.readFile(saved(name), 'utf8'));
    if (Boolean(value.synthetic) !== Boolean(input.synthetic)) throw new Guard(`${name} mixes artificial and real data`);
    return value;
  };

  let name = input.stage;
  let summary;
  let table;
  if (input.stage === 'long') {
    if (!input.reference || !input.longReads) throw new Guard('The long stage needs the reference and the long reads');
    const file = input.synthetic ? { name: basename(input.longReads) } : await checkFile(input.longReads, LONG_READS);
    const ref = await prepareReference(Liatir, input.reference, input.scratch, steps);
    const base = join(dir, 'long');
    const mapped = await run('minimap2', ['-ax', 'map-hifi', '--secondary=no', '-Y', '-t', threads, '-R', '@RG\\tID:long\\tSM:long', '-o', `${base}.sam`, ref.fasta, input.longReads], 'align');
    await run('samtools', ['sort', '-@', threads, '-m', '1G', '-T', `${base}.tmp`, '-O', 'bam,level=1', '-o', `${base}.bam`, `${base}.sam`], 'sort');
    await fs.rm(`${base}.sam`);
    await run('samtools', ['index', '-@', threads, `${base}.bam`], 'index');
    const flagstat = JSON.parse((await run('samtools', ['flagstat', '-@', threads, '-O', 'json', `${base}.bam`], 'flagstat')).stdout.join('\n'));
    const coverage = (await run('samtools', ['coverage', '-q', String(RULES.minMapQ), `${base}.bam`], 'coverage')).stdout.filter((l) => l.trim());
    summary = { stage: 'long', input: file, reference: { source: ref.source, fastaSha256: ref.fastaSha256 }, flagstat,
      minimap2: mapped.stderr.filter((l) => /Version|Real time/.test(l)) };
    table = coverage.join('\n') + '\n';
  } else if (input.stage === 'sites') {
    const sam = join(dir, 'zone.sam');
    // 0x104 drops unmapped and secondary records; supplementary pieces of a read are kept and joined.
    await run('samtools', ['view', '-@', threads, '-q', String(RULES.minMapQ), '-F', '0x104', '-o', sam, join(dir, 'long.bam'),
      `${RULES.contig}:${RULES.start - 20000}-${RULES.stop + 20000}`], 'test stretch');
    ({ summary, table } = await findSites({
      samPath: sam, snpsPath: join(input.scratch, 'markers', 'snps.tsv'), fasta: join(input.scratch, 'ref', 'GCA_021613535.1.fa'), snpsSha256: SNPS_SHA256
    }));
    await fs.rm(sam);
  } else if (input.stage === 'count') {
    const lib = LIBRARIES[input.label];
    if (!lib || !input.readsR1 || !input.readsR2) throw new Guard('The count stage needs a known label, readsR1 and readsR2');
    const sites = await loadSites(saved('sites'));
    if (Boolean(sites.synthetic) !== Boolean(input.synthetic)) throw new Guard('sites mixes artificial and real data');
    // The rules stop the test before any descendant library is opened.
    if (sites.verdict !== 'continue') throw new Guard(`Discovery ended the test: ${sites.problems.join('; ')}`);
    if (input.label !== 'ancestor') {
      const gate = await load('confirm');
      if (gate.verdict !== 'continue') throw new Guard(`The founding clone ended the test: ${gate.problems.join('; ')}`);
    }
    const files = input.synthetic ? [] : [await checkFile(input.readsR1, lib.r1), await checkFile(input.readsR2, lib.r2)];
    const result = await countLibrary({ sites: sites.qualified, r1: input.readsR1, r2: input.readsR2, expectedPairs: input.synthetic ? null : lib.pairs });
    name = `count-${input.label}`;
    summary = { stage: 'count', library: input.label, run: lib.run, line: lib.line, generation: lib.generation, inputs: files, ...result };
    table = countTable(result.counts);
  } else if (input.stage === 'confirm') {
    const [sites, ancestor] = [await load('sites'), await load('count-ancestor')];
    summary = { stage: 'confirm', ...confirm(sites.qualified, ancestor.counts) };
    table = countTable(summary.loci.map((s) => s.ancestor));
  } else if (input.stage === 'decide') {
    const gate = await load('confirm');
    if (gate.verdict !== 'continue') throw new Guard(`The founding clone ended the test: ${gate.problems.join('; ')}`);
    const counts = {};
    for (const lib of [...DESCENDANTS.test, ...DESCENDANTS.comparison]) counts[lib] = (await load(`count-${lib}`)).counts;
    summary = { stage: 'decide', ...decide(gate.confirmed, counts) };
    const libs = Object.keys(counts);
    table = tsv(['start', 'end', 'length', 'kind', 'locus', 'discovery_minor', 'call', 'comparison_both', ...libs.flatMap((l) => [`${l}_joined`, `${l}_left`, `${l}_right`])],
      summary.rows.map((r) => [r.pos, r.end, r.length, r.kind, r.locus, r.discoveryMinor.toFixed(3), r.call, r.comparison ? 1 : 0,
        ...libs.flatMap((l) => [r.counts[l].joined, r.counts[l].left, r.counts[l].right])]));
  } else {
    throw new Guard(`Unknown stage ${input.stage}`);
  }

  summary = { ...summary, ...(input.synthetic ? { synthetic: true } : {}), steps,
    plugin: { name: 'liatir-60-two-forms', version: '1.0.0', node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary, null, 2) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table } };
});
