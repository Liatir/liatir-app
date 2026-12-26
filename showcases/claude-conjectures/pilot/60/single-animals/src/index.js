import { promises as fs } from 'node:fs';
import { join, basename } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, checkFile } from '../../plugin/src/tools.js';
import { readAll } from '../../two-forms/src/reads.js';
import { openDesk } from '../../other-lines/src/desk.js';
import { median } from '../../other-lines/src/markers.js';
import { GENOME, LIMITS, DECISION } from './rules.js';
import { animalOf } from './inputs.js';
import { firstLetters, piecesOf } from './genome.js';
import { molecules, lookAt, findSites, readSite } from './place.js';
import { lock, decide } from './decide.js';

const PLUGIN = { name: 'liatir-60-single-animals', version: '1.0.0' };
const inputs = {
  stage: field.string({ label: 'Stage: assemble, map, look, sites, lock, read or decide', required: true }),
  scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
  animal: field.string({ label: 'Animal, such as NORD6-b. The first of its group, NORD6-a, gives the genome. For decide: every animal, separated by commas', required: true }),
  part: field.string({ label: 'Part of the genome to search, such as 1/8 (sites stage)', default: '1/1' }),
  parts: field.number({ label: 'Number of parts to join (lock stage)', default: 1 }),
  reads: field.file({ label: 'Reads of the animal (assemble and map stages)', accept: ['fastq.gz'] }),
  synthetic: field.boolean({ label: 'Artificial test data: skip the published checksums', default: false }),
  threads: field.number({ label: 'Threads', default: 6 })
};
const outputs = {
  summary: output.file({ label: 'Summary', ext: ['json'] }),
  table: output.file({ label: 'Table', ext: ['tsv'] })
};
const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';
const share = (n, total) => (total ? n / total : 0);
const sum = (list, value) => list.reduce((n, x) => n + value(x), 0);

export default definePlugin({ inputs, outputs }).main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const dir = join(input.scratch, 'single-animals');
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const synthetic = Boolean(input.synthetic);
  const desk = (rules) => openDesk({ Liatir, dir, title: '60 single animals', rules, synthetic, threads });
  const { steps, run, saved, load } = desk(LIMITS);
  let rules = LIMITS;

  const { stage, animal: label } = input;
  const about = stage === 'decide' ? {} : animalOf(label, synthetic);
  if (!about) throw new Guard(`Unknown animal ${label}`);
  const first = `${about.group}-a`;
  if (['assemble', 'sites', 'lock'].includes(stage) && label !== first) throw new Guard(`Only ${first} gives the genome and the sites of its group`);
  const fasta = join(dir, `${about.group}.fa`);
  const bam = join(dir, `${label}.bam`);
  let name = `${stage}-${label}`;

  /** Molecules by contig, from every read that meets the listed places or one region. */
  const moleculesAt = async ({ places, region }) => {
    const [sam, bed] = ['sam', 'bed'].map((ext) => join(dir, `${name}.${ext}`));
    if (places) await fs.writeFile(bed, places.map(({ contig, pos }) => `${contig}\t${pos}\t${pos + 1}\n`).join(''));
    await run('samtools', ['view', '-@', threads, '-o', sam, ...(places ? ['-M', '-L', bed, bam] : [bam, `${region.contig}:${region.start + 1}-${region.stop}`])], `reads of ${name}`);
    const byContig = new Map();
    const offsets = [];
    const n = { reads: 0, molecules: 0 };
    for (const [contig, reads] of await readAll(sam)) {
      const found = molecules(reads);
      found.offsets.forEach((count, i) => { offsets[i] = (offsets[i] ?? 0) + count; });
      n.reads += reads.length;
      n.molecules += found.molecules.length;
      byContig.set(contig, found.molecules);
    }
    await fs.rm(sam);
    return { at: (contig) => byContig.get(contig) ?? [], read: { ...n, offsets } };
  };

  let summary;
  let table;
  if (stage === 'assemble' || stage === 'map') {
    if (!input.reads) throw new Guard(`The ${stage} stage needs the reads of the animal`);
    rules = GENOME;
    const file = synthetic ? { name: basename(input.reads) } : await checkFile(input.reads, about);
    if (stage === 'assemble') {
      const work = join(dir, `${label}.assembly`);
      await fs.rm(work, { recursive: true, force: true });
      await fs.mkdir(work);
      // The artificial genome is small: a twentieth of the letters covers it more than 50 times.
      const used = await firstLetters(input.reads, join(work, 'reads.fa'), GENOME.assembleLetters / (synthetic ? 20 : 1));
      const assemble = (...more) => run('hifiasm', ['-o', join(work, 'a'), '-t', threads, ...more, join(work, 'reads.fa')], `assemble ${label}`);
      const { stderr } = await assemble();
      // Its last step can take the depth of one chromosome copy for that of both, and then leaves the two copies in separate
      // pieces. Repeat that step, on the saved overlaps, with the depth of both copies from the last count that saw two peaks.
      const peaks = stderr.flatMap((l) => { const m = /peak_hom: (\d+); peak_het: (-?\d+)/.exec(l); return m ? [{ both: Number(m[1]), one: Number(m[2]) }] : []; });
      const depth = peaks.findLast((p) => p.one > 0)?.both ?? 2 * peaks.at(-1).both;
      await assemble('--hom-cov', String(depth));
      const { pieces, fastaSha256 } = await piecesOf(join(work, 'a.bp.p_ctg.gfa'), fasta);
      await fs.rm(work, { recursive: true });
      const total = sum(pieces, (p) => p.length);
      const long = pieces.filter((p) => p.length >= GENOME.minContig);
      let half = 0;
      summary = { animal: label, input: file, used, version: stderr.find((l) => l.includes('Version'))?.trim() ?? null, peaks, depth, fastaSha256, total, pieces: pieces.length,
        n50: pieces.find((p) => (half += p.length) >= total / 2)?.length ?? 0, inLong: share(sum(long, (p) => p.length), total), long };
      table = tsv(['piece', 'length', 'depth'], pieces.map((p) => [p.name, p.length, p.depth]));
    } else {
      const [sam, part] = ['map.sam', 'part.bam'].map((ext) => join(dir, `${label}.${ext}`));
      const aligned = await run('minimap2', ['-ax', 'map-hifi', '--secondary=no', '-Y', '-Q', '-t', threads, '-o', sam, fasta, input.reads], `align ${label}`);
      await run('samtools', ['view', '-@', threads, '-F', '0x104', '-q', String(GENOME.minMapQ), '-O', 'bam,level=1', '-o', part, sam], `select ${label}`);
      await fs.rm(sam);
      await run('samtools', ['sort', '-@', threads, '-m', '1G', '-T', join(dir, `${label}.tmp`), '-o', bam, part], `sort ${label}`);
      await fs.rm(part);
      await run('samtools', ['index', '-@', threads, bam], `index ${label}`);
      // minimap2 reports each batch of reads it has aligned. The sum proves that the file was read to its end.
      const reads = sum(aligned.stderr, (line) => Number(/ mapped (\d+) sequences/.exec(line)?.[1] ?? 0));
      if (about.reads && reads !== about.reads) throw new Guard(`${label}: ${reads} reads aligned, ${about.reads} published`);
      summary = { animal: label, input: file, reads };
      table = tsv(['animal', 'reads'], [[label, reads]]);
    }
  } else if (stage === 'look') {
    const { long } = await desk(GENOME).load(`assemble-${first}`);
    const step = Math.max(LIMITS.minStep, Math.ceil(sum(long, (p) => p.length) / LIMITS.places));
    const places = long.flatMap((p) => Array.from({ length: Math.max(1, Math.floor(p.length / step)) }, (_, i) => ({ contig: p.name, pos: Math.min(p.length, step) / 2 + i * step | 0 })));
    const { at, read } = await moleculesAt({ places });
    const seen = places.map(({ contig, pos }) => ({ contig, ...lookAt(at(contig), pos) }));
    const typical = median(seen.map((p) => p.depth));
    const contigs = long.map((p) => {
      const mine = seen.filter((s) => s.contig === p.name);
      const depth = median(mine.map((s) => s.depth)) / typical;
      const two = share(mine.filter((s) => s.markers.length).length, mine.length);
      return { name: p.name, length: p.length, depth, two, own: depth >= LIMITS.depthLow && depth <= LIMITS.depthHigh && two >= LIMITS.twoCopies };
    });
    const own = new Set(contigs.filter((c) => c.own).map((c) => c.name));
    const good = seen.filter((s) => own.has(s.contig) && s.markers.length);
    const [A, B, mixed, switched] = ['A', 'B', 'mixed', 'switch'].map((c) => sum(good, (s) => s.copies[c]));
    summary = { animal: label, ...read, typical, contigs, ownLength: sum(contigs.filter((c) => c.own), (c) => c.length), places: seen,
      perCopy: median(good.flatMap((s) => [s.copies.A, s.copies.B])), markersPerPlace: median(good.map((s) => s.markers.length)),
      switched: share(switched, A + B + switched), mixed: share(mixed, A + B + mixed),
      third: share(good.filter((s) => s.third?.found).length, good.filter((s) => s.third).length) };
    table = tsv(['contig', 'position', 'depth', 'crossing', 'A', 'B', 'few', 'mixed', 'switch', 'markers', 'third'],
      seen.map((s) => [s.contig, s.pos, s.depth, s.crossing, ...['A', 'B', 'few', 'mixed', 'switch'].map((c) => s.copies[c]), s.markers.length, s.third ? Number(s.third.found) : '']));
  } else if (stage === 'sites') {
    const [mine, of] = input.part.split('/').map(Number);
    name = `sites-${label}-${mine}`;
    const { contigs, typical } = await load(`look-${label}`);
    const chunks = contigs.filter((c) => c.own).flatMap((c) => Array.from({ length: Math.ceil(c.length / LIMITS.chunk) }, (_, i) =>
      ({ contig: c.name, start: i * LIMITS.chunk, stop: Math.min(c.length, (i + 1) * LIMITS.chunk) }))).filter((_, i) => i % of === mine - 1);
    const sites = [];
    for (const region of chunks) sites.push(...await findSites({ all: (await moleculesAt({ region })).at(region.contig), region, typical, fasta }));
    summary = { animal: label, part: input.part, searched: sum(chunks, (c) => c.stop - c.start), sites };
    table = tsv(['contig', 'start', 'end', 'type', 'length', 'kind', 'A_with', 'A_without', 'B_with', 'B_without', 'skipped', 'kept', 'elsewhere', 'reasons'],
      sites.map((s) => [s.contig, s.pos, s.end, s.type, s.len, s.kind, s.tally.A.with, s.tally.A.without, s.tally.B.with, s.tally.B.without, s.skipped, s.kept, s.elsewhere, s.reasons.join('; ')]));
  } else if (stage === 'lock') {
    const parts = [];
    for (let i = 1; i <= input.parts; i++) parts.push(await load(`sites-${label}-${i}`));
    if (parts.some((p, i) => p.part !== `${i + 1}/${input.parts}`)) throw new Guard('The parts do not belong together');
    const all = parts.flatMap((p) => p.sites);
    const reasons = {};
    for (const s of all) for (const r of s.reasons) reasons[`${s.kind}: ${r}`] = (reasons[`${s.kind}: ${r}`] ?? 0) + 1;
    const sites = lock(all);
    summary = { animal: label, searched: sum(parts, (p) => p.searched), found: all.length, reasons, sites };
    table = tsv(['contig', 'start', 'end', 'length', 'kind', 'share'], sites.map((s) => [s.contig, s.pos, s.end, s.len, s.kind, s.share ?? '']));
  } else if (stage === 'read') {
    const { sites } = await load(`lock-${first}`);
    const { at, read } = await moleculesAt({ places: sites });
    const seen = sites.map((site) => ({ contig: site.contig, pos: site.pos, kind: site.kind, ...readSite(at(site.contig), site) }));
    summary = { animal: label, ...read, sites: seen };
    table = tsv(['contig', 'position', 'kind', 'molecule', 'start', 'end', 'copy', 'form'], seen.flatMap((s) => s.rows.map((r) => [s.contig, s.pos, s.kind, r.name, r.start, r.end, r.copy, r.form])));
  } else if (stage === 'decide') {
    name = 'decide';
    rules = { ...LIMITS, decision: DECISION };
    const animals = [];
    for (const one of label.split(',')) {
      const { group, role } = animalOf(one, synthetic);
      const [{ sites, searched }, { third }, read] = [await load(`lock-${group}-a`), await load(`look-${one}`), await load(`read-${one}`)];
      animals.push({ label: one, group, role, third, density: sites.filter((s) => s.kind === 'candidate').length / searched * 1e6, sites: sites.map((site, i) => ({ site, seen: read.sites[i] })) });
    }
    summary = decide({ animals, ...(synthetic ? { minAnimals: 1, minSpecies: 1 } : {}) });
    table = tsv(['animal', 'contig', 'start', 'end', 'length', 'kind', 'share', 'A_with', 'A_without', 'B_with', 'B_without', 'counts', 'found', 'expected'], summary.animals.flatMap((a) =>
      a.loci.map((l) => [a.label, l.contig, l.pos, l.end, l.length, l.kind, l.share ?? '', l.A.with, l.A.without, l.B.with, l.B.without, Number(l.counts), l.found, l.expected.toFixed(2)])));
  } else {
    throw new Guard(`Unknown stage ${stage}`);
  }

  summary = { stage, ...summary, ...(synthetic ? { synthetic: true } : {}), rules, steps,
    plugin: { ...PLUGIN, node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table } };
});
