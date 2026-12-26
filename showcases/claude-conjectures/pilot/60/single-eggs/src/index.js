import { promises as fs } from 'node:fs';
import { join, basename } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, checkFile } from '../../plugin/src/tools.js';
import { prepareReference } from '../../plugin/src/map.js';
import { readAll } from '../../two-forms/src/reads.js';
import { countLibrary } from '../../two-forms/src/count.js';
import { forms } from '../../two-forms/src/verdict.js';
import { openDesk } from '../../other-lines/src/desk.js';
import { keepUnique, median } from '../../other-lines/src/markers.js';
import { screenLibrary } from '../../other-lines/src/screen.js';
import { qualify } from '../../other-lines/src/regions.js';
import { EVENTS as OTHER } from '../../other-lines/src/inputs.js';
import { EVENTS as SINGLE } from '../../one-copy/src/inputs.js';
import { molecules, depthAt } from '../../single-animals/src/place.js';
import { lock } from '../../single-animals/src/decide.js';
import { GENOME, LIMITS, DECISION } from './rules.js';
import { LIBRARIES, LONG_READS, CHROMOSOMES, lineOf } from './inputs.js';
import { searchStretch, keepReadable } from './sites.js';
import { addUp, compare, confirm, lostCopy, oneGenome, sameShare } from './decide.js';

const PLUGIN = { name: 'liatir-60-single-eggs', version: '1.0.0' };
const inputs = {
  stage: field.string({ label: 'Stage: long, sites, lock, count, confirm, screen, regions or decide', required: true }),
  scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
  reference: field.file({ label: 'Reference genome (long stage)', accept: ['fasta.gz'] }),
  longReads: field.file({ label: 'Long reads of the founding culture (long stage)', accept: ['fastq.gz'] }),
  part: field.string({ label: 'Part of the genome to search, such as 1/8 (sites stage)', default: '1/1' }),
  parts: field.number({ label: 'Number of parts to join (lock stage)', default: 1 }),
  label: field.string({ label: 'Library, such as H2B4-119 (count and screen stages)' }),
  readsR1: field.file({ label: 'Reads R1 (count and screen stages)', accept: ['fastq.gz'] }),
  readsR2: field.file({ label: 'Reads R2 (count and screen stages)', accept: ['fastq.gz'] }),
  synthetic: field.boolean({ label: 'Artificial test data: skip the published checksums', default: false }),
  threads: field.number({ label: 'Threads', default: 6 })
};
const outputs = {
  summary: output.file({ label: 'Summary', ext: ['json'] }),
  table: output.file({ label: 'Table', ext: ['tsv'] })
};
const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';
// Artificial data covers part of one chromosome. See fixture.mjs for the four lines.
const ARTIFICIAL = { chromosomes: ['CP075497.1'], libraries: ['ancestor', 'Same-1', 'Settled-1', 'One-1', 'Two-1'] };

export default definePlugin({ inputs, outputs }).main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const dir = join(input.scratch, 'single-eggs');
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const synthetic = Boolean(input.synthetic);
  const desk = (rules) => openDesk({ Liatir, dir, title: '60 single eggs', rules, synthetic, threads });
  const { steps, run, saved, load } = desk(LIMITS);
  const ALL = { ...LIMITS, decision: DECISION };
  let rules = LIMITS;
  const [chromosomes, labels] = synthetic ? [ARTIFICIAL.chromosomes, ARTIFICIAL.libraries] : [CHROMOSOMES, Object.keys(LIBRARIES)];
  const lines = [...new Set(labels.filter((l) => l !== 'ancestor').map(lineOf))];
  const fasta = join(input.scratch, 'ref', 'GCA_021613535.1.fa');
  const bam = join(dir, 'long.bam');
  const library = async () => {
    const lib = LIBRARIES[input.label] ?? {};
    if (!labels.includes(input.label) || !input.readsR1 || !input.readsR2) throw new Guard('This stage needs a known label, readsR1 and readsR2');
    const files = synthetic ? [] : [await checkFile(input.readsR1, lib.r1), await checkFile(input.readsR2, lib.r2)];
    return { about: { library: input.label, run: lib.run, inputs: files }, reads: { r1: input.readsR1, r2: input.readsR2, expectedPairs: synthetic ? null : lib.pairs } };
  };
  const { stage } = input;
  let name = stage;
  let summary;
  let table;

  if (stage === 'long') {
    if (!input.reference || !input.longReads) throw new Guard('The long stage needs the reference and the long reads');
    rules = GENOME;
    const file = synthetic ? { name: basename(input.longReads) } : await checkFile(input.longReads, LONG_READS);
    const ref = await prepareReference(Liatir, input.reference, input.scratch, steps);
    const sam = join(dir, 'long.sam');
    const aligned = await run('minimap2', ['-ax', 'map-hifi', '--secondary=no', '-Y', '-Q', '-t', threads, '-o', sam, ref.fasta, input.longReads], 'align');
    await run('samtools', ['sort', '-@', threads, '-m', '1G', '-T', join(dir, 'long.tmp'), '-o', bam, sam], 'sort');
    await fs.rm(sam);
    await run('samtools', ['index', '-@', threads, bam], 'index');
    const reads = aligned.stderr.reduce((n, line) => n + Number(/ mapped (\d+) sequences/.exec(line)?.[1] ?? 0), 0);
    summary = { input: file, reads, reference: { source: ref.source, fastaSha256: ref.fastaSha256, contigs: ref.contigs } };
    table = tsv(['reads'], [[reads]]);
  } else if (stage === 'sites') {
    const [mine, of] = input.part.split('/').map(Number);
    name = `sites-${mine}`;
    const { reference } = await desk(GENOME).load('long');
    const chunks = reference.contigs.filter((c) => chromosomes.includes(c.name)).flatMap((c) => Array.from({ length: Math.ceil(c.length / LIMITS.chunk) }, (_, i) =>
      ({ contig: c.name, start: i * LIMITS.chunk, stop: Math.min(c.length, (i + 1) * LIMITS.chunk) }))).filter((_, i) => i % of === mine - 1);
    const [found, sites] = [[], []];
    for (const region of chunks) {
      const sam = join(dir, `${name}.sam`);
      await run('samtools', ['view', '-@', threads, '-q', String(LIMITS.minMapQ), '-F', '0x104', '-o', sam, bam, `${region.contig}:${region.start + 1}-${region.stop}`], `reads of ${name}`);
      const { molecules: all } = molecules((await readAll(sam, region.contig)).get(region.contig) ?? []);
      await fs.rm(sam);
      const typical = median(Array.from({ length: 200 }, (_, i) => depthAt(all, region.start + ((i + 0.5) * (region.stop - region.start)) / 200)).filter(Boolean));
      const some = await searchStretch({ all, region, typical, fasta });
      found.push({ ...region, typical, markers: some.markers });
      sites.push(...some.sites);
    }
    summary = { part: input.part, sites: (await keepReadable(sites, fasta)).filter((s) => !s.reasons.length), found: sites.length,
      stretches: (await keepUnique(found, fasta)).map((s) => { let last = -Infinity; return { ...s, markers: s.markers.filter((m) => m.pos - last >= LIMITS.markerGap && ((last = m.pos), true)) }; }) };
    table = tsv(['contig', 'start', 'end', 'length', 'kind', 'share'], summary.sites.map((s) => [s.contig, s.pos, s.end, s.len, s.kind, s.share ?? '']));
  } else if (stage === 'lock') {
    const parts = [];
    for (let i = 1; i <= input.parts; i++) parts.push(await load(`sites-${i}`));
    if (parts.some((p, i) => p.part !== `${i + 1}/${input.parts}`)) throw new Guard('The parts do not belong together');
    const all = lock(parts.flatMap((p) => p.sites));
    const [candidates, controls] = ['candidate', 'control'].map((kind) => all.filter((s) => s.kind === kind));
    const step = Math.max(1, controls.length / LIMITS.maxControls);
    const markers = parts.flatMap((p) => p.stretches).sort((a, b) => a.contig.localeCompare(b.contig) || a.start - b.start)
      .flatMap((s, stretch) => s.markers.map((m) => ({ contig: s.contig, stretch, ...m })));
    summary = { candidates: candidates.length, controls: controls.length, sites: [...candidates, ...controls.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step))], markers };
    table = tsv(['contig', 'start', 'end', 'length', 'kind', 'share'], summary.sites.map((s) => [s.contig, s.pos, s.end, s.len, s.kind, s.share ?? '']));
  } else if (stage === 'screen') {
    const { about, reads } = await library();
    name = `screen-${input.label}`;
    summary = { ...about, ...(await screenLibrary({ markers: (await load('lock')).markers, ...reads })) };
    table = tsv(['library', 'pairs', 'letters'], [[input.label, summary.pairs, summary.letters]]);
  } else if (stage === 'regions') {
    rules = ALL;
    const { markers } = await load('lock');
    const screens = {};
    for (const label of labels) screens[label] = (await load(`screen-${label}`)).counts;
    const size = Object.fromEntries((await desk(GENOME).load('long')).reference.contigs.map((c) => [c.name, c.length]));
    const events = lines.flatMap((line) => chromosomes.map((contig) => ({ id: `${line}:${contig}`, line, contig, start: 0, stop: size[contig] })));
    summary = { stretches: qualify({ markers, screens, events, libraryNames: labels, limits: DECISION }) };
    table = tsv(['line', 'contig', 'library', 'typical_depth', 'copy_ratio', 'problem', 'lost_length'], summary.stretches.flatMap((e) =>
      e.libraries.map((l) => [e.line, e.contig, l.label, l.typicalDepth, l.copyRatio ?? '', l.problem ?? '', e.lostLength])));
  } else if (stage === 'count') {
    // The founding culture is read first. No line is opened for segments before its places are confirmed there.
    const { sites } = await load(input.label === 'ancestor' ? 'lock' : 'confirm');
    const { about, reads } = await library();
    name = `count-${input.label}`;
    summary = { ...about, ...(await countLibrary({ sites, ...reads })) };
    table = tsv(['position', 'kind', 'joined', 'left', 'right', 'conflict', 'joined_A', 'joined_B', 'retained_A', 'retained_B'],
      summary.counts.map((c) => [c.pos, c.kind, c.joined, c.left, c.right, c.conflict, c.copies.joined.R, c.copies.joined.L, c.copies.retained.R, c.copies.retained.L]));
  } else if (stage === 'confirm') {
    const sites = confirm({ sites: (await load('lock')).sites, ancestor: (await load('count-ancestor')).counts });
    summary = { candidates: sites.filter((s) => s.kind === 'candidate').length, controls: sites.filter((s) => s.kind === 'control').length, sites };
    table = tsv(['contig', 'start', 'kind', 'share'], sites.map((s) => { const f = forms(s.founding); return [s.contig, s.pos, s.kind, (f.withSegment / f.total).toFixed(4)]; }));
  } else if (stage === 'decide') {
    rules = ALL;
    const { sites } = await load('confirm');
    const { stretches } = await desk(ALL).load('regions');
    const counts = {};
    for (const label of labels.filter((l) => l !== 'ancestor')) counts[label] = (await load(`count-${label}`)).counts;
    const wasRead = (line, s) => [...OTHER, ...SINGLE].some((e) => e.line === line && e.contig === s.contig && s.pos >= e.start && s.pos < e.stop);
    const result = lines.map((line) => {
      const mine = labels.filter((l) => l !== 'ancestor' && lineOf(l) === line);
      return { line, sites: sites.map((site, i) => {
        const stretch = stretches.find((e) => e.line === line && e.contig === site.contig);
        const lost = lostCopy(site, stretch);
        // Where a copy is lost, only the samples that lost it are read.
        const { words, segment, ...about } = site;
        return { ...about, lost, read: wasRead(line, site), now: addUp((lost ? stretch.used : mine).map((l) => counts[l][i])) };
      }) };
    });
    const few = synthetic ? { minLines: 1 } : {};
    summary = { oneGenome: { new: oneGenome({ lines: result, ...few }), readBefore: oneGenome({ lines: result, read: true, minLines: 1 }) }, sameShare: sameShare({ lines: result, ...few }),
      sites: result.flatMap(({ line, sites: s }) => s.map((x) => ({ line, contig: x.contig, pos: x.pos, len: x.len, kind: x.kind, lost: x.lost, read: x.read, ...compare(x), copies: x.now.copies }))) };
    table = tsv(['line', 'contig', 'position', 'kind', 'lost', 'share_founding', 'share_line', 'fragments', 'call'],
      summary.sites.map((s) => [s.line, s.contig, s.pos, s.kind, s.lost ?? '', s.before.toFixed(4), s.after.toFixed(4), s.total, s.kind === 'candidate' ? s.call : '']));
  } else {
    throw new Guard(`Unknown stage ${stage}`);
  }

  summary = { stage, ...summary, ...(synthetic ? { synthetic: true } : {}), rules, steps,
    plugin: { ...PLUGIN, node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table } };
});
