import { promises as fs } from 'node:fs';
import { join, basename } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, checkFile } from '../../plugin/src/tools.js';
import { prepareReference } from '../../plugin/src/map.js';
import { assignCopies } from '../../two-forms/src/reads.js';
import { scoreSites } from '../../two-forms/src/sites.js';
import { RULES } from '../../two-forms/src/rules.js';
import { openDesk } from '../../other-lines/src/desk.js';
import { stretchesOf, discover, keepUnique } from '../../other-lines/src/markers.js';
import { qualify, outside } from '../../other-lines/src/regions.js';
import { LIMITS } from './rules.js';
import { LIBRARIES, NANOPORE, EVENTS, ARTIFICIAL } from './inputs.js';
import { letters, readMolecules } from './molecules.js';
import { enough, decide } from './decide.js';

const PLUGIN = { name: 'liatir-60-long-molecules', version: '1.0.0' };
const inputs = {
  stage: field.string({ label: 'Stage: map, lost, sites, molecules or decide', required: true }),
  scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
  library: field.string({ label: 'Library: accurate, nanopore-1 or nanopore-2 (map and molecules stages)' }),
  reference: field.file({ label: 'Reference genome (map stage)', accept: ['fasta.gz'] }),
  reads: field.file({ label: 'Reads of the library (map stage)', accept: ['fastq.gz'] }),
  synthetic: field.boolean({ label: 'Artificial test data: skip the published checksums', default: false }),
  threads: field.number({ label: 'Threads', default: 6 })
};
const outputs = {
  summary: output.file({ label: 'Summary', ext: ['json'] }),
  table: output.file({ label: 'Table', ext: ['tsv'] })
};
const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';
const around = ({ contig, start, stop }) => ({ contig, start: Math.max(0, start - LIMITS.margin), stop: stop + LIMITS.margin });

export default definePlugin({ inputs, outputs }).main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const dir = join(input.scratch, 'long-molecules');
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const synthetic = Boolean(input.synthetic);
  const events = synthetic ? ARTIFICIAL : EVENTS;
  const rules = { ...RULES, ...LIMITS };
  const fasta = join(input.scratch, 'ref', 'GCA_021613535.1.fa');
  const bamOf = (library) => join(dir, `${library}.bam`);
  const { steps, run, saved, load, passed, readsOf } = openDesk({ Liatir, dir, title: '60 long molecules', rules, synthetic, threads });

  let name = input.stage;
  let summary;
  let table;
  if (input.stage === 'map') {
    const { library } = input;
    const lib = LIBRARIES[library];
    if (!lib || !input.reference || !input.reads) throw new Guard('The map stage needs a known library, its reads and the reference');
    name = `map-${library}`;
    const file = synthetic ? { name: basename(input.reads) } : await checkFile(input.reads, lib);
    const ref = await prepareReference(Liatir, input.reference, input.scratch, steps);
    const [sam, part, bed] = ['sam', 'part.bam', 'bed'].map((ext) => join(dir, `${library}.${ext}`));
    await fs.writeFile(bed, stretchesOf(events).map((s) => `${s.contig}\t${s.start}\t${s.stop}\n`).join(''));
    const aligned = await run('minimap2', ['-ax', lib.preset, '--secondary=no', '-Y', '-Q', '-t', threads, '-o', sam, ref.fasta, input.reads], `align ${library}`);
    // Only alignments that meet a place of this test are kept: a whole library would fill the disk.
    await run('samtools', ['view', '-@', threads, '-q', String(rules.minMapQ), '-F', '0x104', '-L', bed, '-b', '-o', part, sam], `select ${library}`);
    const samBytes = (await fs.stat(sam)).size;
    await fs.rm(sam);
    await run('samtools', ['sort', '-@', threads, '-m', '1G', '-T', join(dir, `${library}.tmp`), '-o', bamOf(library), part], `sort ${library}`);
    await fs.rm(part);
    await run('samtools', ['index', '-@', threads, bamOf(library)], `index ${library}`);
    // minimap2 reports each batch of reads it has aligned. The sum proves that the file was read to its end.
    const reads = aligned.stderr.reduce((n, line) => n + Number(/ mapped (\d+) sequences/.exec(line)?.[1] ?? 0), 0);
    if (!synthetic && lib.reads && reads !== lib.reads) throw new Guard(`${library}: ${reads} reads aligned, ${lib.reads} published`);
    summary = { library, input: file, reads, samBytes, reference: { source: ref.source, fastaSha256: ref.fastaSha256 } };
    table = tsv(['library', 'reads'], [[library, reads]]);
  } else if (input.stage === 'lost') {
    // Markers from the accurate reads of the founding culture, then the letters that each library shows at them.
    const found = [];
    for (const region of stretchesOf(events)) {
      const { reads, copies } = await readsOf(bamOf('accurate'), region);
      found.push({ ...region, reads: reads.length, copiesRemoved: copies, ...discover({ reads, region }) });
    }
    const stretches = await keepUnique(found, fasta);
    const labels = { ancestor: 'accurate', ...Object.fromEntries(NANOPORE.map((l) => [`${events[0].line}-${l}`, l])) };
    const screens = {};
    for (const [label, library] of Object.entries(labels)) {
      screens[label] = [];
      for (const s of stretches) screens[label] = screens[label].concat(letters((await readsOf(bamOf(library), s)).reads, s.markers));
    }
    const markers = stretches.flatMap((s, stretch) => s.markers.map(({ pos, a, b }) => ({ contig: s.contig, stretch, pos, a, b })));
    summary = { stretches: stretches.map(({ markers: kept, ...s }) => ({ ...s, markers: kept.length })), markers, screens,
      events: qualify({ markers, screens, events, libraryNames: Object.keys(labels), limits: LIMITS }) };
    table = tsv(['event', 'group', 'library', 'typical_depth', 'copy_ratio', 'problem', 'event_usable', 'lost_length', 'markers', 'retention_per_window'],
      summary.events.flatMap((e) => e.libraries.map((l) => [e.id, e.group, l.label, l.typicalDepth, l.copyRatio ?? '', l.problem ?? '', e.usable ? 1 : 0, e.lostLength, e.markers.length, l.retention.map((r) => r ?? '-').join(' ')])));
  } else if (input.stage === 'sites') {
    const places = [];
    const sites = [];
    const lines = [];
    for (const event of (await load('lost')).events.filter((e) => e.usable)) {
      const { qualified, table: rows, verdict, problems, ...about } = await scoreSites({ ...(await readsOf(bamOf('accurate'), around(event))),
        markers: event.markers, fasta, region: event, exclude: outside(event, LIMITS) });
      const { R, L, mixed } = about.assigned;
      const fits = mixed / Math.max(1, R + L + mixed) <= RULES.maxUnassigned;
      places.push({ event: event.id, group: event.group, fits, ...about });
      if (fits) sites.push(...qualified.map(({ words, ...site }) => ({ ...site, event: event.id, group: event.group, contig: event.contig })));
      const [header, ...body] = rows.trim().split('\n');
      if (!lines.length) lines.push(`event\t${header}`);
      lines.push(...body.map((r) => `${event.id}\t${r}`));
    }
    summary = { places, sites, ...enough({ sites, ...(synthetic ? { minCandidates: 1, minControls: 1 } : {}) }) };
    table = lines.join('\n') + '\n';
  } else if (input.stage === 'molecules') {
    if (!NANOPORE.includes(input.library)) throw new Guard('The molecules stage needs a Nanopore library');
    name = `molecules-${input.library}`;
    // The rules stop the test before any Nanopore molecule is opened for segments.
    const { sites } = await passed('sites');
    const places = [];
    for (const event of (await load('lost')).events) {
      const mine = sites.filter((s) => s.event === event.id);
      if (!mine.length) continue;
      const { reads, copies } = await readsOf(bamOf(input.library), around(event));
      const assigned = assignCopies(reads, event.markers);
      places.push({ event: event.id, reads: reads.length, copiesRemoved: copies, assigned, ...readMolecules(reads, mine) });
    }
    summary = { library: input.library, places };
    table = tsv(['event', 'molecule', 'start', 'end', 'forms'], places.flatMap((p) => p.rows.map((r) => [p.event, r.name, r.start, r.end, r.forms])));
  } else if (input.stage === 'decide') {
    const { sites } = await passed('sites');
    const read = {};
    for (const library of NANOPORE) read[library] = (await load(`molecules-${library}`)).places;
    const result = (libraries) => decide({
      places: read[NANOPORE[0]].map(({ event }) => ({ event, group: events.find((e) => e.id === event).group, sites: sites.filter((s) => s.event === event),
        rows: libraries.flatMap((l) => read[l].find((p) => p.event === event).rows) })),
      ...(synthetic ? { minCandidates: 1, minControls: 1, minPairs: 1 } : {})
    });
    // Both libraries together decide. Each one alone is reported.
    summary = { ...result(NANOPORE), alone: Object.fromEntries(NANOPORE.map((l) => [l, result([l])])) };
    table = tsv(['event', 'group', 'kind', 'contig', 'start', 'end', 'length', 'discovery_minor', 'with', 'without', 'other', 'call'],
      summary.loci.map((l) => [l.event, l.group, l.kind, l.contig, l.pos, l.end, l.length, l.discoveryMinor.toFixed(3), l.withSegment, l.without, l.other, l.call]));
  } else {
    throw new Guard(`Unknown stage ${input.stage}`);
  }

  summary = { stage: input.stage, ...summary, ...(synthetic ? { synthetic: true } : {}), rules, steps,
    plugin: { ...PLUGIN, node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table } };
});
