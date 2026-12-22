import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { TEST, COMPARISON } from './inputs.js';
import { Guard, exists, runTool } from './tools.js';

// Fixed before any read was mapped (plan step 1, report/60.md). Changing one is a new analysis.
export const RULES = {
  contig: 'CP075497.1',          // chromosome 6 in GCA_021613535.1
  window: 100000,
  publishedEnd: 3150000,         // Table S1: D5C3 terminal interval 0–3.15 Mb in AV20
  agreement: 500000,             // a recovered boundary within ±0.5 Mb of 3.15 Mb
  minQual: 30, minMapQ: 20, minBaseQ: 20, maxDepth: 1000,
  depthLow: 0.5, depthHigh: 2,   // usable site depth, relative to the sample's median window depth
  hetLow: 0.2, hetHigh: 0.8,     // alternative-allele fraction called heterozygous
  homTail: 0.02,                 // at most this fraction of either allele is called homozygous
  minMarkers: 10,                // markers needed for an informative window
  lostRetention: 0.1,            // a window is lost when at most this share of markers stays heterozygous
  minInterval: 1000000,
  keptRetention: 0.8,            // D5C3 must stay heterozygous elsewhere on chromosome 6
  copyLow: 0.8, copyHigh: 1.25   // median depth ratio inside the interval, every library
};

const median = (values) => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const round = (value, digits = 4) => (value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits);

function classify(ref, alt, med) {
  const depth = ref + alt;
  if (!med || depth < RULES.depthLow * med || depth > RULES.depthHigh * med) return 'out';
  const fraction = alt / depth;
  if (fraction >= RULES.hetLow && fraction <= RULES.hetHigh) return 'het';
  if (fraction <= RULES.homTail || fraction >= 1 - RULES.homTail) return 'hom';
  return 'mid';
}

/** Walk in from one chromosome end over windows lost in every test library. */
function terminal(rows, fromStart) {
  const order = fromStart ? rows : [...rows].reverse();
  let last = -1;
  for (let i = 0; i < order.length; i++) {
    const row = order[i];
    if (row.markers < RULES.minMarkers) continue;
    if (TEST.every((t) => row.retention[t] !== null && row.retention[t] <= RULES.lostRetention)) last = i;
    else break;
  }
  if (last < 0) return null;
  const span = order.slice(0, last + 1);
  const start = Math.min(...span.map((r) => r.start));
  const end = Math.max(...span.map((r) => r.end));
  return { end: fromStart ? 'start' : 'end', start, stop: end, length: end - start };
}

/**
 * Score chromosome 6 from per-window depth sums and biallelic SNP allele depths.
 * Markers are sites heterozygous in both comparison libraries; the test line is scored on them.
 */
export function analyze({ length, depthLines, snpLines, samples }) {
  const order = [...TEST, ...COMPARISON];
  if (samples.join(',') !== order.join(',')) throw new Guard(`Sample order ${samples.join(',')}`);
  const nWindows = Math.ceil(length / RULES.window);
  const rows = Array.from({ length: nWindows }, (_, w) => ({
    start: w * RULES.window, end: Math.min(length, (w + 1) * RULES.window), markers: 0,
    depth: {}, ratio: {}, het: Object.fromEntries(order.map((s) => [s, 0])),
    test: Object.fromEntries(TEST.map((t) => [t, { het: 0, hom: 0, mid: 0, out: 0, minor: 0, reads: 0 }])),
    retention: {}
  }));

  for (const line of depthLines) {
    const cols = line.split('\t');
    const w = Math.floor(Number(cols[1]) / RULES.window);
    const width = Number(cols[2]) - Number(cols[1]);
    order.forEach((s, i) => { rows[w].depth[s] = Number(cols[3 + i]) / width; });
  }
  const medDepth = Object.fromEntries(order.map((s) => [s, median(rows.map((r) => r.depth[s]))]));
  for (const row of rows) for (const s of order) row.ratio[s] = medDepth[s] ? row.depth[s] / medDepth[s] : null;

  let sites = 0;
  for (const line of snpLines) {
    const cols = line.split('\t');
    const w = Math.floor((Number(cols[0]) - 1) / RULES.window);
    const ads = cols.slice(4).map((ad) => ad.split(',').map(Number));
    if (ads.length !== order.length || ads.some((ad) => ad.length !== 2 || ad.some((n) => !Number.isFinite(n)))) continue;
    sites++;
    const calls = Object.fromEntries(order.map((s, i) => [s, classify(ads[i][0], ads[i][1], medDepth[s])]));
    for (const s of order) if (calls[s] === 'het') rows[w].het[s]++;
    if (!COMPARISON.every((s) => calls[s] === 'het')) continue;
    rows[w].markers++;
    TEST.forEach((t, i) => {
      const cell = rows[w].test[t];
      cell[calls[t]]++;
      if (calls[t] !== 'out') { cell.minor += Math.min(...ads[i]); cell.reads += ads[i][0] + ads[i][1]; }
    });
  }
  for (const row of rows) for (const t of TEST) {
    const { het, hom } = row.test[t];
    row.retention[t] = het + hom ? het / (het + hom) : null;
  }

  const intervals = [terminal(rows, true), terminal(rows, false)].filter((iv) => iv && iv.length >= RULES.minInterval);
  const reasons = [];
  let interval = null;
  if (intervals.length !== 1) reasons.push(intervals.length ? 'lost windows at both ends' : 'no terminal interval lost in both D5C3 libraries');
  else interval = intervals[0];

  let checks = null;
  if (interval) {
    const inside = rows.filter((r) => r.start >= interval.start && r.end <= interval.stop);
    const outside = rows.filter((r) => (r.end <= interval.start || r.start >= interval.stop) && r.markers >= RULES.minMarkers);
    const boundary = interval.end === 'start' ? interval.stop : length - interval.start;
    checks = {
      orientation: interval.end === 'start' ? 'as published (interval at coordinate 0)' : 'reversed (interval at the far end)',
      boundaryFromEnd: boundary,
      publishedAgreement: Math.abs(boundary - RULES.publishedEnd) <= RULES.agreement,
      keptElsewhere: Object.fromEntries(TEST.map((t) => [t, round(median(outside.map((r) => r.retention[t])))])),
      copyRatioInside: Object.fromEntries(order.map((s) => [s, round(median(inside.map((r) => r.ratio[s])))])),
      residualMinorFraction: Object.fromEntries(TEST.map((t) => {
        const minor = inside.reduce((a, r) => a + r.test[t].minor, 0);
        const reads = inside.reduce((a, r) => a + r.test[t].reads, 0);
        return [t, reads ? round(minor / reads, 5) : null];
      })),
      markersInside: inside.reduce((a, r) => a + r.markers, 0)
    };
    for (const t of TEST) if (!(checks.keptElsewhere[t] >= RULES.keptRetention)) reasons.push(`${t} not heterozygous elsewhere on chromosome 6`);
    for (const s of order) {
      const ratio = checks.copyRatioInside[s];
      if (!(ratio >= RULES.copyLow && ratio <= RULES.copyHigh)) reasons.push(`${s} depth ratio ${ratio} inside the interval`);
    }
  }
  const verdict = reasons.length ? 'failed' : checks.publishedAgreement ? 'recovered' : 'recovered with a different boundary';

  const header = ['start', 'end', 'markers',
    ...order.map((s) => `ratio_${s}`), ...order.map((s) => `het_${s}`), ...TEST.map((t) => `retention_${t}`)];
  const table = [header.join('\t'), ...rows.map((r) => [r.start, r.end, r.markers,
    ...order.map((s) => round(r.ratio[s], 3)), ...order.map((s) => r.het[s]), ...TEST.map((t) => round(r.retention[t], 3))].join('\t'))];

  return {
    summary: {
      stage: 'markers', rules: RULES, contigLength: length, snpSites: sites,
      medianWindowDepth: Object.fromEntries(order.map((s) => [s, round(medDepth[s], 2)])),
      markers: rows.reduce((a, r) => a + r.markers, 0), interval, checks, verdict, reasons
    },
    table: table.join('\n') + '\n'
  };
}

/** Pile up the four libraries on chromosome 6 with the bundled tools, then score them. */
export async function scoreMarkers(Liatir, input) {
  const ref = join(input.scratch, 'ref', 'GCA_021613535.1.fa');
  if (!(await exists(join(input.scratch, 'ref', 'ready.json')))) throw new Guard('Reference not prepared; run the map stage first');
  const bams = [...TEST, ...COMPARISON].map((label) => join(input.scratch, 'bam', `${label}.bam`));
  const dir = join(input.scratch, 'markers');
  await fs.mkdir(dir, { recursive: true });
  const steps = [];
  const run = async (cmd, args, label) => {
    const result = await runTool(Liatir, cmd, args, { label: `60 markers ${label}` });
    steps.push(result.record);
    return result;
  };

  await run('samtools', ['quickcheck', '-v', ...bams], 'check BAM files');
  const fai = (await fs.readFile(`${ref}.fai`, 'utf8')).split('\n').map((l) => l.split('\t'));
  const length = Number(fai.find((cols) => cols[0] === RULES.contig)?.[1]);
  if (!length) throw new Guard(`${RULES.contig} missing from the reference`);
  const bed = join(dir, 'windows.bed');
  const windows = [];
  for (let s = 0; s < length; s += RULES.window) windows.push(`${RULES.contig}\t${s}\t${Math.min(length, s + RULES.window)}`);
  await fs.writeFile(bed, windows.join('\n') + '\n');

  const depth = await run('samtools', ['bedcov', '-Q', String(RULES.minMapQ), '-j', bed, ...bams], 'window depth');
  const pileup = join(dir, 'pileup.bcf');
  const calls = join(dir, 'calls.bcf');
  const snps = join(dir, 'snps.tsv');
  await run('bcftools', ['mpileup', '-f', ref, '-r', RULES.contig, '-a', 'FORMAT/AD,FORMAT/DP',
    '-q', String(RULES.minMapQ), '-Q', String(RULES.minBaseQ), '-d', String(RULES.maxDepth), '-O', 'b', '-o', pileup, ...bams], 'pileup');
  await run('bcftools', ['call', '-m', '-v', '-O', 'b', '-o', calls, pileup], 'call');
  const samples = (await run('bcftools', ['query', '-l', calls], 'samples')).stdout.filter(Boolean);
  await run('bcftools', ['query', '-i', `TYPE="snp" && N_ALT=1 && QUAL>=${RULES.minQual}`,
    '-f', '%POS\\t%REF\\t%ALT\\t%QUAL[\\t%AD]\\n', '-o', snps, calls], 'biallelic SNPs');
  const version = (await run('bcftools', ['--version'], 'version')).stdout.slice(0, 2);

  const result = analyze({
    length,
    depthLines: depth.stdout.filter((l) => l.trim()),
    snpLines: (await fs.readFile(snps, 'utf8')).split('\n').filter(Boolean),
    samples
  });
  result.summary.tools = { bcftools: version };
  result.summary.steps = steps;
  return result;
}
