import { promises as fs } from 'node:fs';
import { join, basename } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, checkFile, exists, runTool } from '../../plugin/src/tools.js';
import { prepareReference } from '../../plugin/src/map.js';
import { loadReads } from '../../two-forms/src/reads.js';
import { scoreSites } from '../../two-forms/src/sites.js';
import { countLibrary } from '../../two-forms/src/count.js';
import { RULES } from './rules.js';
import { LONG_READS } from './inputs.js';
import { stretchesOf, discover, keepUnique } from './markers.js';
import { screenLibrary } from './screen.js';
import { qualify, outside } from './regions.js';

const inputs = {
  stage: field.string({ label: 'Stage: long, markers, screen, regions, sites, count, confirm or decide', required: true }),
  scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
  reference: field.file({ label: 'Reference genome (long stage)', accept: ['fasta.gz'] }),
  longReads: field.file({ label: 'Long reads (long stage)', accept: ['fastq.gz'] }),
  readsR1: field.file({ label: 'Reads R1 (screen and count stages)', accept: ['fastq.gz'] }),
  readsR2: field.file({ label: 'Reads R2 (screen and count stages)', accept: ['fastq.gz'] }),
  label: field.string({ label: 'Library label, such as H2B4-119 (screen and count stages)' }),
  synthetic: field.boolean({ label: 'Artificial test data: skip the published checksums', default: false }),
  threads: field.number({ label: 'Threads', default: 6 })
};
const outputs = {
  summary: output.file({ label: 'Summary', ext: ['json'] }),
  table: output.file({ label: 'Table', ext: ['tsv'] })
};

const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';

/**
 * The stages shared by the tests that look at several lines. A study brings its places (`events`), its `libraries`, its
 * `limits` for a lost copy, and how it confirms and decides. `variant` may rename and relax the last two stages.
 */
export const createStudy = ({ folder, title, plugin, limits, libraries, events: published, artificial, extraInputs = {}, variant = () => ({}), confirm, decide }) =>
  definePlugin({ inputs: { ...inputs, ...extraInputs }, outputs }).main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const dir = join(input.scratch, folder);
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const synthetic = Boolean(input.synthetic);
  const events = synthetic ? artificial.events : published;
  const libraryNames = synthetic ? artificial.libraries : Object.keys(libraries);
  const { suffix = '', decision = {} } = variant(input, synthetic);
  const confirmName = `confirm${suffix}`;
  const rules = { ...RULES, ...limits };
  const fasta = join(input.scratch, 'ref', 'GCA_021613535.1.fa');
  const longBam = join(dir, 'long.bam');
  const steps = [];
  const run = async (cmd, args, label) => {
    const result = await runTool(Liatir, cmd, args, { label: `${title} ${label}` });
    steps.push(result.record);
    return result;
  };
  const saved = (name) => join(dir, `${name}.json`);
  const load = async (name) => {
    if (!(await exists(saved(name)))) throw new Guard(`Missing ${name}; run its stage first`);
    const value = JSON.parse(await fs.readFile(saved(name), 'utf8'));
    if (Boolean(value.synthetic) !== synthetic) throw new Guard(`${name} mixes artificial and real data`);
    if (JSON.stringify(value.rules) !== JSON.stringify(rules)) throw new Guard(`${name} was made with other rules`);
    return value;
  };
  const passed = async (name) => {
    const value = await load(name);
    if (value.verdict !== 'continue') throw new Guard(`The ${name} stage ended the test: ${value.problems.join('; ')}`);
    return value;
  };
  const readsOf = async ({ contig, start, stop }) => {
    const sam = join(dir, 'stretch.sam');
    // 0x104 drops unmapped and secondary records; supplementary pieces of a read are kept and joined.
    await run('samtools', ['view', '-@', threads, '-q', String(RULES.minMapQ), '-F', '0x104', '-o', sam, longBam, `${contig}:${start + 1}-${stop}`], `${contig} ${start}`);
    const reads = await loadReads(sam, contig);
    await fs.rm(sam);
    return reads;
  };
  const library = async () => {
    const lib = libraries[input.label];
    if (!lib || !libraryNames.includes(input.label) || !input.readsR1 || !input.readsR2) throw new Guard('This stage needs a known label, readsR1 and readsR2');
    const files = synthetic ? [] : [await checkFile(input.readsR1, lib.r1), await checkFile(input.readsR2, lib.r2)];
    return { about: { library: input.label, run: lib.run, inputs: files }, reads: { r1: input.readsR1, r2: input.readsR2, expectedPairs: synthetic ? null : lib.pairs } };
  };
  const flat = (markers) => markers.stretches.flatMap((s, stretch) => s.markers.map((m) => ({ contig: s.contig, stretch, ...m })));

  let name = input.stage;
  let summary;
  let table;
  if (input.stage === 'long') {
    if (!input.reference || !input.longReads) throw new Guard('The long stage needs the reference and the long reads');
    const file = synthetic ? { name: basename(input.longReads) } : await checkFile(input.longReads, LONG_READS);
    const ref = await prepareReference(Liatir, input.reference, input.scratch, steps);
    const sam = join(dir, 'long.sam');
    await run('minimap2', ['-ax', 'map-hifi', '--secondary=no', '-Y', '-t', threads, '-R', '@RG\\tID:long\\tSM:long', '-o', sam, ref.fasta, input.longReads], 'align');
    await run('samtools', ['sort', '-@', threads, '-m', '1G', '-T', join(dir, 'long.tmp'), '-O', 'bam,level=1', '-o', longBam, sam], 'sort');
    await fs.rm(sam);
    await run('samtools', ['index', '-@', threads, longBam], 'index');
    const flagstat = (await run('samtools', ['flagstat', '-@', threads, longBam], 'flagstat')).stdout;
    summary = { input: file, reference: { source: ref.source, fastaSha256: ref.fastaSha256 }, flagstat };
    table = flagstat.join('\n') + '\n';
  } else if (input.stage === 'markers') {
    const found = [];
    for (const region of stretchesOf(events)) {
      const { reads, copies } = await readsOf(region);
      found.push({ ...region, reads: reads.length, copiesRemoved: copies, ...discover({ reads, region }) });
    }
    const stretches = await keepUnique(found, fasta);
    summary = { stretches };
    table = tsv(['contig', 'start', 'stop', 'reads', 'typical_depth', 'markers_found', 'markers'],
      stretches.map((s) => [s.contig, s.start, s.stop, s.reads, s.typicalDepth, s.found, s.markers.length]));
  } else if (input.stage === 'screen') {
    const { about, reads } = await library();
    name = `screen-${input.label}`;
    summary = { ...about, ...(await screenLibrary({ markers: flat(await load('markers')), ...reads })) };
    table = tsv(['library', 'pairs', 'letters'], [[input.label, summary.pairs, summary.letters]]);
  } else if (input.stage === 'regions') {
    const markers = flat(await load('markers'));
    const screens = {};
    for (const label of libraryNames) screens[label] = (await load(`screen-${label}`)).counts;
    const areas = qualify({ markers, screens, events, libraryNames, limits });
    summary = { events: areas };
    table = tsv(['event', 'group', 'library', 'typical_depth', 'copy_ratio', 'problem', 'event_usable', 'lost_length', 'markers', 'retention_per_window'],
      areas.flatMap((e) => e.libraries.map((l) => [e.id, e.group, l.label, l.typicalDepth, l.copyRatio ?? '', l.problem ?? '', e.usable ? 1 : 0, e.lostLength, e.markers.length, l.retention.map((r) => r ?? '-').join(' ')])));
  } else if (input.stage === 'sites') {
    const areas = (await load('regions')).events.filter((e) => e.usable);
    const results = [];
    const loci = [];
    const lines = [];
    for (const event of areas) {
      const found = await scoreSites({ ...(await readsOf({ contig: event.contig, start: Math.max(0, event.start - limits.margin), stop: event.stop + limits.margin })),
        markers: event.markers, fasta, region: event, exclude: outside(event, limits) });
      const { qualified, table: rows, verdict, problems, ...about } = found;
      const { R, L, mixed } = found.assigned;
      const fits = mixed / Math.max(1, R + L + mixed) <= RULES.maxUnassigned;
      results.push({ event: event.id, fits, ...about });
      const [header, ...body] = rows.trim().split('\n');
      if (!lines.length) lines.push(`event\t${header}`);
      lines.push(...body.map((r) => `${event.id}\t${r}`));
      // Each locus counts once, through its best covered site.
      if (fits) loci.push(...qualified.filter((s) => s.represents).map((s) => ({ ...s, name: `${event.id}/${s.locus}`, event: event.id, line: event.line, group: event.group, contig: event.contig })));
    }
    summary = { events: results, loci };
    table = lines.join('\n') + '\n';
  } else if (input.stage === 'count') {
    // The rules stop the test before any descendant library is opened for segments.
    if (input.label !== 'ancestor') await passed(confirmName);
    const areas = Object.fromEntries((await load('regions')).events.map((e) => [e.id, e]));
    const { loci } = await load('sites');
    const mine = input.label === 'ancestor' ? loci : loci.filter((s) => areas[s.event].used.includes(input.label));
    const { about, reads } = await library();
    const result = mine.length ? await countLibrary({ sites: mine, ...reads }) : { pairs: 0, letters: 0, counts: [] };
    result.counts = result.counts.map((c, i) => ({ name: mine[i].name, ...c }));
    name = `count-${input.label}`;
    summary = { ...about, ...result };
    table = tsv(['locus', 'joined', 'left', 'right', 'retained', 'conflict', 'joined_R', 'joined_L', 'retained_R', 'retained_L'],
      result.counts.map((c) => [c.name, c.joined, c.left, c.right, c.retained, c.conflict, c.copies.joined.R, c.copies.joined.L, c.copies.retained.R, c.copies.retained.L]));
  } else if (input.stage === 'confirm') {
    name = confirmName;
    summary = { ...confirm({ loci: (await load('sites')).loci, ancestor: (await load('count-ancestor')).counts, ...decision }), limits: decision };
    table = tsv(['locus', 'joined', 'left', 'right'], summary.confirmed.map((s) => [s.name, s.ancestor.joined, s.ancestor.left, s.ancestor.right]));
  } else if (input.stage === 'decide') {
    name = `decide${suffix}`;
    const { confirmed } = await passed(confirmName);
    const areas = (await load('regions')).events.filter((e) => e.usable);
    const counts = {};
    for (const label of new Set(areas.flatMap((e) => e.used))) counts[label] = (await load(`count-${label}`)).counts;
    summary = { ...decide({ confirmed, events: areas, counts, ...decision }), limits: decision };
    table = tsv(['locus', 'line', 'group', 'contig', 'start', 'end', 'length', 'kind', 'discovery_minor', 'call', 'joined/left/right in each library'],
      summary.rows.map((r) => [r.name, r.line, r.group, r.contig, r.pos, r.end, r.length, r.kind, r.discoveryMinor.toFixed(3), r.call,
        Object.entries(r.counts).map(([l, c]) => `${l} ${c.joined}/${c.left}/${c.right}`).join('; ')]));
  } else {
    throw new Guard(`Unknown stage ${input.stage}`);
  }

  summary = { stage: input.stage, ...summary, ...(synthetic ? { synthetic: true } : {}), rules, steps,
    plugin: { ...plugin, node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table } };
});
