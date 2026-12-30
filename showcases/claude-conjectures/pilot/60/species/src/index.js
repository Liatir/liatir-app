import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { definePlugin, field, output } from '@liatir/api';
import { Guard, exists, gunzipTo } from '../../plugin/src/tools.js';
import { openDesk } from '../../other-lines/src/desk.js';
import { median } from '../../other-lines/src/markers.js';
import { GENOME, LIMITS } from '../../single-animals/src/rules.js';
import { readGenome } from '../../nuclei/src/genome.js';
import { PLACES, DECISION, ENDS } from './rules.js';
import { besideOf, contigsOf, readPlaces } from './places.js';
import { lookThere, direction, decide } from './decide.js';
import { draw } from './figure.js';
import { cutsOf, learn, bestCut, beats, judgeEnds } from './ends.js';

const PLUGIN = { name: 'liatir-60-species', version: '1.0.0' };
const inputs = {
  stage: field.string({ label: 'Stage: prepare, places, compare, decide, learn, ends or figure', required: true }),
  scratch: field.string({ label: 'Working directory of the test on single animals', required: true }),
  genome: field.file({ label: 'Genome of one animal (prepare stage)', accept: ['fasta.gz'] }),
  one: field.string({ label: 'Species whose sites are looked up, such as NORD6', required: true }),
  two: field.string({ label: 'Species in which they are looked up, such as AUS7', default: '' }),
  wild: field.string({ label: 'Species whose ends the figure shows, such as NORD6,AUS7', default: '' }),
  synthetic: field.boolean({ label: 'Artificial test data', default: false }),
  threads: field.number({ label: 'Threads', default: 6 })
};
const outputs = {
  summary: output.file({ label: 'Summary', ext: ['json'] }),
  table: output.file({ label: 'Table', ext: ['tsv'] }),
  figure: { ...output.file({ label: 'Figure (figure stage)', ext: ['svg'] }), availableWhen: { input: 'stage', equals: 'figure' } }
};
const NAMES = { NORD6: 'Adineta, Svalbard', AUS7: 'Adineta, Norway', AUS9: 'Macrotrachela, Norway', LONGA1: 'Macrotrachela, Svalbard' };
const TITLES = { 'the segments are as old as the split between the species, and rare in both': 'Two species share many rare segments, and the ends look alike in all',
  'the segments are younger than the split between the species': 'Two species do not share their rare segments' };
const tsv = (header, rows) => [header, ...rows].map((r) => r.join('\t')).join('\n') + '\n';

export default definePlugin({ inputs, outputs }).main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  const { stage, one, two } = input;
  const dir = join(input.scratch, 'species');
  const earlier = join(input.scratch, 'single-animals');
  await fs.mkdir(dir, { recursive: true });
  const threads = String(Math.max(1, Math.floor(input.threads || 6)));
  const synthetic = Boolean(input.synthetic);
  const open = (where, rules) => openDesk({ Liatir, dir: where, title: '60 species', rules, synthetic, threads });
  const { steps, run, saved, load } = open(dir, PLACES);
  const animals = open(earlier, LIMITS);
  let rules = PLACES;
  let name = `${stage}-${one}${two && `-${two}`}`;
  let summary;
  let table;
  let figure;

  const fastaOf = (group) => join(dir, `${group}.fa`);
  const genomeOf = async (group) => { const genome = await readGenome(fastaOf(group)); return { genome, contigs: contigsOf(genome) }; };
  /** Every site of the animal that finds the sites of a species, refused ones too, with letters read by the test on single animals. */
  const sitesOf = async (group) => {
    const parts = [];
    for (let i = 1; await exists(animals.saved(`sites-${group}-a-${i}`)); i++) parts.push(await animals.load(`sites-${group}-a-${i}`));
    if (!parts.length || parts.some((p, i) => p.part !== `${i + 1}/${parts.length}`)) throw new Guard(`The site lists of ${group} are not complete`);
    return parts.flatMap((p) => p.sites).map(({ rows, ...s }) => s);
  };
  const good = (sites) => sites.filter((s) => !s.reasons.length);

  if (stage === 'prepare') {
    if (!input.genome) throw new Guard('The prepare stage needs the genome');
    const { fastaSha256 } = await open(earlier, GENOME).load(`assemble-${one}-a`);
    if (await gunzipTo(input.genome, fastaOf(one)) !== fastaSha256) throw new Guard(`This is not the genome that the test on single animals built for ${one}`);
    // Sites were searched only in pieces of the animal itself with both chromosome copies.
    const own = new Set((await animals.load(`look-${one}-a`)).contigs.filter((c) => c.own).map((c) => c.name));
    const { genome, contigs } = await genomeOf(one);
    const pieces = [...own].map((c) => contigs.get(c));
    await fs.writeFile(join(dir, `${one}.own.fa`), pieces.map((c) => `>${c.name}\n${genome.text.latin1Slice(c.start, c.start + c.length)}\n`).join(''));
    summary = { species: one, fastaSha256, pieces: pieces.length, letters: pieces.reduce((n, c) => n + c.length, 0) };
    table = tsv(['species', 'pieces', 'letters'], [[one, summary.pieces, summary.letters]]);
  } else if (stage === 'places') {
    // Only the letters beside each site are read here, never the segment.
    const { genome, contigs } = await genomeOf(one);
    const sites = good(await sitesOf(one)).map(({ contig, pos, end, kind }) => ({ contig, pos, end, kind }));
    const beside = sites.map((s) => besideOf(genome, contigs, s));
    const [query, paf] = [join(dir, `${name}.fa`), join(dir, `${name}.paf`)];
    await fs.writeFile(query, beside.map((b, i) => `>${i}\n${b.left}${b.right}\n`).join(''));
    await run('minimap2', ['-c', '-x', 'asm20', '--secondary=yes', '-N', String(PLACES.hits), '-p', '0.5', '-t', threads, '-o', paf, join(dir, `${two}.own.fa`), query], `places of ${one} in ${two}`);
    const places = await readPlaces(paf, beside.map((b) => ({ junction: b.junction })));
    const rows = sites.map((s, i) => ({ ...s, places: places[i] }));
    const of = (kind) => rows.filter((r) => r.kind === kind);
    const found = (kind) => of(kind).filter((r) => r.places.length);
    summary = { one, two, rows, segments: of('candidate').length, segmentsPlaced: found('candidate').length, ordinary: of('control').length, ordinaryPlaced: found('control').length,
      different: median([...found('candidate'), ...found('control')].map((r) => Math.min(...r.places.map((p) => p.different)))) };
    table = tsv(['one', 'two', 'segments', 'placed', 'ordinary', 'placed', 'different'], [[one, two, summary.segments, summary.segmentsPlaced, summary.ordinary, summary.ordinaryPlaced, summary.different]]);
  } else if (stage === 'compare') {
    rules = { ...PLACES, decision: DECISION };
    const { rows } = await load(`places-${one}-${two}`);
    const mine = new Map(good(await sitesOf(one)).map((s) => [`${s.contig}:${s.pos}:${s.end}:${s.kind}`, s]));
    const there = await sitesOf(two);
    const { genome, contigs } = await genomeOf(two);
    const genomeThere = ({ contig, pos, extra }) => { const c = contigs.get(contig); return genome.text.latin1Slice(c.start + pos, c.start + Math.min(c.length, pos + extra)); };
    const looked = rows.map((r, i) => {
      const site = mine.get(`${r.contig}:${r.pos}:${r.end}:${r.kind}`);
      const seen = lookThere({ site, places: r.places, there, genomeThere });
      // Chance: the same segment at the place of another site
      const other = rows[(i + Math.floor(rows.length / 2)) % rows.length];
      const moved = lookThere({ site, places: other.places, there, genomeThere }).shows === 'rare again';
      return { contig: r.contig, pos: r.pos, len: site.len, kind: r.kind, share: site.pooled, compared: r.places.length > 0, ...seen, moved };
    });
    summary = { ...direction({ one, two, rows: looked }), rows: looked };
    table = tsv(['kind', 'length', 'compared', 'shows', 'changed', 'different'], looked.map((r) => [r.kind, r.len, Number(r.compared), r.shows, r.changed?.toFixed(4) ?? '', r.different ?? '']));
  } else if (stage === 'decide') {
    rules = { ...PLACES, decision: DECISION };
    const directions = [];
    for (const [a, b] of [[one, two], [two, one]]) { directions.push(direction({ one: a, two: b, rows: (await open(dir, rules).load(`compare-${a}-${b}`)).rows })); }
    summary = { verdict: decide(directions), directions };
    table = tsv(['one', 'two', 'segments', 'rare_again', 'ordinary', 'rare_again', 'p', 'changed_segments', 'changed_beside'], directions.map((d) => [d.one, d.two, d.segments, d.again, d.ordinary, d.ordinaryAgain, d.p.toExponential(1), d.change.segment, d.change.beside]));
  } else if (stage === 'learn' || stage === 'ends') {
    rules = ENDS;
    const { genome, contigs } = await genomeOf(one);
    const cuts = good(await sitesOf(one)).map((s) => {
      const { left, right } = besideOf(genome, contigs, s);
      return { kind: s.kind, cuts: cutsOf({ left, segment: s.segment, right }) };
    }).filter((s) => s.cuts.length);
    const [segments, ordinary] = ['candidate', 'control'].map((kind) => cuts.filter((s) => s.kind === kind).map((s) => s.cuts));
    const score = (pattern, list) => list.map((c) => bestCut(pattern, c).score);
    if (stage === 'learn') {
      // Each half is scored with the pattern of the other half, so no site helps to judge itself.
      const half = (list, n) => list.filter((_, i) => i % 2 === n);
      const halves = [0, 1].map((n) => ({ pattern: learn(half(segments, 1 - n)), segments: half(segments, n), ordinary: half(ordinary, n) }));
      summary = { species: one, pattern: learn(segments), within: halves.map((h) => beats(score(h.pattern, h.segments), score(h.pattern, h.ordinary))) };
    } else {
      const { pattern } = await open(dir, ENDS).load(`learn-${two}`);
      const seen = beats(score(pattern, segments), score(pattern, ordinary));
      const own = learn(segments);
      summary = { species: one, learnedIn: two, ...seen, result: judgeEnds(seen), own };
    }
    const shown = summary.pattern ?? summary.own;
    table = tsv(['position', 'A', 'C', 'G', 'T'], shown.map((p, i) => [i - ENDS.outside + (i >= ENDS.outside ? 1 : 0), ...['A', 'C', 'G', 'T'].map((l) => p[l].toFixed(2))]));
  } else if (stage === 'figure') {
    const { verdict, directions } = await open(dir, { ...PLACES, decision: DECISION }).load(`decide-${one}-${two}`);
    const ends = [];
    for (const species of input.wild.split(',')) { const { segments, ordinary, wins, result, learnedIn } = await open(dir, ENDS).load(`ends-${species}-VAGA`); ends.push({ species, learnedIn, segments, ordinary, wins, result }); }
    summary = { verdict, directions, ends };
    figure = draw({ directions, ends, names: NAMES, title: TITLES[verdict] ?? verdict });
    table = tsv(['species', 'segments', 'ordinary', 'wins', 'result'], ends.map((e) => [e.species, e.segments, e.ordinary, e.wins.toFixed(3), e.result]));
  } else {
    throw new Guard(`Unknown stage ${stage}`);
  }

  summary = { stage, ...summary, ...(synthetic ? { synthetic: true } : {}), rules, steps,
    plugin: { ...PLUGIN, node: process.version }, wallSeconds: Math.round((Date.now() - started) / 1000) };
  const content = JSON.stringify(summary) + '\n';
  await fs.writeFile(saved(name), content);
  return { summary: { fileName: `${name}.json`, content }, table: { fileName: `${name}.tsv`, content: table }, ...(figure ? { figure: { fileName: `${name}.svg`, content: figure } } : {}) };
});
