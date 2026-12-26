import { promises as fs } from 'node:fs';
import { join, basename } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, checkFile, exists, gunzipTo } from '../../plugin/src/tools.js';
import { readAll } from '../../two-forms/src/reads.js';
import { median } from '../../other-lines/src/markers.js';
import { openDesk } from '../../other-lines/src/desk.js';
import { molecules, depthAt } from '../../single-animals/src/place.js';
import { GENOME, LISTS, CONTACT, DECISION } from './rules.js';
import { REFERENCE, LONG_READS, CONTACTS } from './inputs.js';
import { readGenome, binsOf } from './genome.js';
import { findExtra, wordCounter, lockLists } from './lists.js';
import { readContacts } from './contacts.js';
import { foresee, decide, listMeetings, splitMeetings } from './decide.js';
import { draw } from './figure.js';

const PLUGIN = { name: 'liatir-60-nuclei', version: '1.0.0' };
const inputs = {
  stage: field.string({ label: 'Stage: long, find, where, lock, trial, foresee, contacts, decide or pairs', required: true }),
  scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
  reference: field.file({ label: 'Reference genome (long stage)', accept: ['fasta.gz'] }),
  longReads: field.file({ label: 'Long reads of the founding culture (long stage). Without them it takes the alignment of the test on single eggs', accept: ['fastq.gz'] }),
  part: field.string({ label: 'Part of the genome, such as 1/8 (find and where stages)', default: '1/1' }),
  parts: field.number({ label: 'Number of parts to join (where and lock stages)', default: 1 }),
  readsR1: field.file({ label: 'Contact reads R1 (trial and contacts stages)', accept: ['fastq.gz'] }),
  readsR2: field.file({ label: 'Contact reads R2 (trial and contacts stages)', accept: ['fastq.gz'] }),
  synthetic: field.boolean({ label: 'Artificial test data: skip the published checksums', default: false }),
  label: field.string({ label: 'Name of an artificial library of contacts', default: '' }),
  threads: field.number({ label: 'Threads', default: 6 })
};
const outputs = {
  summary: output.file({ label: 'Summary', ext: ['json'] }),
  table: output.file({ label: 'Table', ext: ['tsv'] }),
  figure: { ...output.file({ label: 'Figure (decide stage)', ext: ['svg'] }), availableWhen: { input: 'stage', equals: 'decide' } }
};
const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';

export default definePlugin({ inputs, outputs }).main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const dir = join(input.scratch, 'nuclei');
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const synthetic = Boolean(input.synthetic);
  const desk = (rules) => openDesk({ Liatir, dir, title: '60 nuclei', rules, synthetic, threads });
  const { steps, run, saved, load } = desk(LISTS);
  let rules = LISTS;
  const fasta = join(dir, 'genome.fa');
  const bam = join(dir, 'long.bam');
  const { stage } = input;
  let name = stage;
  let summary;
  let table;

  /** The stretches of this part, every one of them read from the alignment by samtools. */
  const mine = async () => {
    const [part, of] = input.part.split('/').map(Number);
    name = `${stage}-${part}`;
    const { contigs } = await desk(GENOME).load('long');
    return contigs.flatMap((c) => Array.from({ length: Math.ceil(c.length / LISTS.chunk) }, (_, i) =>
      ({ contig: c.name, start: i * LISTS.chunk, stop: Math.min(c.length, (i + 1) * LISTS.chunk) }))).filter((_, i) => i % of === part - 1);
  };
  const readsOf = async (args, use) => {
    const sam = join(dir, `${name}.sam`);
    await run('samtools', ['view', '-@', threads, '-o', sam, ...args], `reads of ${name}`);
    const result = await use(sam);
    await fs.rm(sam);
    return result;
  };
  const joined = async (stem) => {
    const parts = [];
    for (let i = 1; i <= input.parts; i++) parts.push(await load(`${stem}-${i}`));
    if (parts.some((p, i) => p.part !== `${i + 1}/${input.parts}`)) throw new Guard('The parts do not belong together');
    return parts;
  };

  if (stage === 'long') {
    if (!input.reference) throw new Guard('The long stage needs the reference');
    rules = GENOME;
    const files = [synthetic ? basename(input.reference) : await checkFile(input.reference, REFERENCE)];
    const fastaSha256 = await gunzipTo(input.reference, fasta);
    if (input.longReads) {
      files.push(synthetic ? basename(input.longReads) : await checkFile(input.longReads, LONG_READS));
      const sam = join(dir, 'long.sam');
      await run('minimap2', ['-ax', 'map-hifi', '--secondary=no', '-Y', '-Q', '-t', threads, '-o', sam, fasta, input.longReads], 'align');
      await run('samtools', ['sort', '-@', threads, '-m', '1G', '-T', join(dir, 'long.tmp'), '-o', bam, sam], 'sort');
      await fs.rm(sam);
      await run('samtools', ['index', '-@', threads, bam], 'index');
    } else if (!(await exists(bam))) {
      // The test on single eggs made this alignment with the same command, reads and genome.
      const before = openDesk({ Liatir, dir: join(input.scratch, 'single-eggs'), title: '60 nuclei', rules: GENOME, synthetic, threads });
      const { input: reads, reference } = await before.load('long');
      if (reference.fastaSha256 !== fastaSha256) throw new Guard('The earlier alignment used another genome');
      files.push(reads);
      for (const end of ['', '.bai']) await fs.link(join(input.scratch, 'single-eggs', `long.bam${end}`), `${bam}${end}`);
    }
    const contigs = (await readGenome(fasta)).contigs.map(({ name: n, length }) => ({ name: n, length }));
    summary = { inputs: files, fastaSha256, contigs };
    table = tsv(['contig', 'length'], contigs.map((c) => [c.name, c.length]));
  } else if (stage === 'find') {
    const [sites, refused] = [[], {}];
    for (const region of await mine()) {
      const { molecules: all } = await readsOf(['-q', String(LISTS.minMapQ), '-F', '0x104', bam, `${region.contig}:${region.start + 1}-${region.stop}`], async (sam) =>
        molecules((await readAll(sam, region.contig)).get(region.contig) ?? []));
      const typical = median(Array.from({ length: 200 }, (_, i) => depthAt(all, region.start + ((i + 0.5) * (region.stop - region.start)) / 200)).filter(Boolean));
      const some = findExtra({ all, region, typical });
      sites.push(...some.sites);
      for (const [reason, n] of Object.entries(some.refused)) refused[reason] = (refused[reason] ?? 0) + n;
    }
    summary = { part: input.part, sites, refused };
    table = tsv(['contig', 'position', 'length', 'kind', 'share', 'words'], sites.map((s) => [s.contig, s.pos, s.len, s.kind, s.share.toFixed(4), s.words.length]));
  } else if (stage === 'where') {
    const regions = await mine();
    const counter = wordCounter((await joined('find')).flatMap((p) => p.sites));
    for (const { contig, start, stop } of regions) await readsOf(['-F', '0x904', bam, `${contig}:${start + 1}-${stop}`], (sam) => counter.read(sam, (c, from) => from >= start && from < stop));
    // The last part also reads what fits nowhere.
    if (input.part === `${input.parts}/${input.parts}`) await readsOf(['-f', '4', bam], (sam) => counter.read(sam, () => true));
    summary = { part: input.part, ...counter.done() };
    table = tsv(['reads'], [[summary.reads]]);
  } else if (stage === 'lock') {
    const sites = (await joined('find')).flatMap((p) => p.sites);
    const parts = await joined('where');
    const counts = new Uint32Array(parts[0].counts.length);
    for (const p of parts) p.counts.forEach((n, i) => { counts[i] += n; });
    const { contigs } = await desk(GENOME).load('long');
    const bins = binsOf(contigs, CONTACT.bin);
    const list = await lockLists({ sites, counts, fasta });
    summary = { reads: parts.reduce((n, p) => n + p.reads, 0), similar: list.similar, lost: list.lost,
      sites: list.sites.map((s) => ({ ...s, bin: bins.of(contigs.findIndex((c) => c.name === s.contig), s.pos) })) };
    table = tsv(['contig', 'position', 'length', 'kind', 'share', 'words'], summary.sites.map((s) => [s.contig, s.pos, s.len, s.kind, s.share.toFixed(4), s.words.length]));
  } else if (stage === 'trial' || stage === 'contacts') {
    rules = { ...LISTS, contact: CONTACT };
    if (!input.readsR1 || !input.readsR2) throw new Guard('This stage needs readsR1 and readsR2');
    const files = synthetic ? [] : [await checkFile(input.readsR1, CONTACTS.r1), await checkFile(input.readsR2, CONTACTS.r2)];
    if (synthetic) name = `${stage}-${input.label}`;
    // The trial leaves the words of the rare segments out of its table, so it cannot see them.
    const { sites: all, similar } = await load('lock');
    const sites = all.map((s) => (stage === 'trial' && s.kind === 'segment' ? { ...s, words: [] } : s));
    const size = synthetic ? { bits: 24, seenBits: 24 } : {};
    const seen = await readContacts({ genome: await readGenome(fasta), sites, r1: input.readsR1, r2: input.readsR2, expectedPairs: synthetic ? null : CONTACTS.pairs, ...size });
    summary = { run: synthetic ? input.label : CONTACTS.run, inputs: files, similar, sites: sites.map(({ words, segment, ...s }, i) => ({ ...s, words: words.length, listed: all[i].words.length })), ...seen };
    table = tsv(['pairs', 'placed', 'copies', 'one_piece', 'near', 'far', 'other_chromosome'], [[seen.pairs, seen.placed, seen.copies, seen.onePiece, seen.near, seen.far, seen.other]]);
  } else if (stage === 'foresee' || stage === 'decide') {
    if (synthetic) name = `${stage}-${input.label}`;
    const library = await desk({ ...LISTS, contact: CONTACT }).load(name.replace(stage, stage === 'decide' ? 'contacts' : 'trial'));
    rules = { ...LISTS, contact: CONTACT, decision: DECISION };
    summary = { run: library.run, ...(stage === 'decide' ? decide(library) : foresee({ library, listed: library.sites.map((s) => s.listed) })) };
    table = stage === 'foresee' ? tsv(['contacts', 'expected', 'together'], [[summary.contacts, summary.expected, summary.together]])
      : tsv(['contacts', 'sites', 'met', 'expected', 'together', 'p', 'ratio', 'amount', 'low', 'high'], ['other', 'far'].flatMap((where) => Object.entries(summary[where]).map(([sites, c]) =>
        [where, sites, c.met, ...[c.expected, c.together].map((x) => x.toFixed(2)), c.p.toExponential(1), ...[c.ratio, c.amount, ...c.amountLimits].map((x) => x.toFixed(2))])));
  } else if (stage === 'pairs') {
    // Reported beside the decision: where the two segments of every meeting lie, and the count for parts of the list
    if (synthetic) name = `${stage}-${input.label}`;
    const library = await desk({ ...LISTS, contact: CONTACT }).load(name.replace(stage, 'contacts'));
    rules = { ...LISTS, contact: CONTACT, decision: DECISION };
    summary = { run: library.run, pairs: listMeetings(library), parts: splitMeetings(library) };
    table = tsv(['contacts', ...['one', 'two'].flatMap((x) => ['contig', 'position', 'length', 'share', 'ends', 'near_the_other'].map((h) => `${x}_${h}`))],
      summary.pairs.map((p) => [p.contacts, ...[p.one, p.two].flatMap((s) => [s.contig, s.pos, s.len, s.share.toFixed(3), s.ends, s.near])]));
  } else {
    throw new Guard(`Unknown stage ${stage}`);
  }

  summary = { stage, ...summary, ...(synthetic ? { synthetic: true } : {}), rules, steps,
    plugin: { ...PLUGIN, node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table },
    ...(stage === 'decide' ? { figure: { fileName: `${name}.svg`, content: draw(summary) } } : {}) };
});
