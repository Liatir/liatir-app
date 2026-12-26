import { promises as fs } from 'node:fs';
import { createHash } from 'node:crypto';
import { RULES } from './rules.js';
import { SNP_COLUMNS, MEDIAN_DEPTH } from './inputs.js';
import { Guard } from '../../plugin/src/tools.js';
import { loadReads, assignCopies, queryAt } from './reads.js';
import { WordIndex, wordsOf } from './words.js';

const median = (values) => { const s = [...values].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const mode = (values) => {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
};
const round = (value, digits = 4) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Markers with both letters in the comparison line and one shared letter left in the test line. */
export function readMarkers(text) {
  const markers = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    const [position, ref, alt, , ...cells] = line.split('\t');
    const share = {};
    const usable = SNP_COLUMNS.every((name, i) => {
      const [a, b] = cells[i].split(',').map(Number);
      share[name] = b / (a + b);
      return a + b >= 0.5 * MEDIAN_DEPTH[name] && a + b <= 2 * MEDIAN_DEPTH[name];
    });
    if (!usable || !['H3C4-68', 'H3C4-133'].every((s) => share[s] >= 0.2 && share[s] <= 0.8)) continue;
    const test = [share['D5C3-45'], share['D5C3-81']];
    const keptAlt = test.every((s) => s >= 0.98);
    if (!keptAlt && !test.every((s) => s <= 0.02)) continue;
    const [kept, lost] = keptAlt ? [alt, ref] : [ref, alt];
    markers.push({ pos: Number(position) - 1, kept: kept.charCodeAt(0), lost: lost.charCodeAt(0) });
  }
  return markers;
}

/** Group matching events seen in different reads into sites. */
export function cluster(reads, region) {
  const all = reads.flatMap((read) => read.events.filter((e) => e.len >= RULES.minEvent && e.len <= RULES.maxEvent
    && e.pos >= region.start && e.pos + (e.type === 'D' ? e.len : 0) <= region.stop));
  const sites = [];
  for (const type of ['I', 'D']) {
    const sorted = all.filter((e) => e.type === type).sort((a, b) => a.pos - b.pos);
    let group = [];
    const close = () => {
      const byLength = group.sort((a, b) => a.len - b.len);
      let part = [];
      const flush = () => {
        if (part.length >= RULES.minFormReads) {
          const pos = mode(part.map((e) => e.pos));
          const len = median(part.map((e) => e.len));
          sites.push({ type, pos, end: type === 'D' ? pos + len : pos, len });
        }
        part = [];
      };
      for (const e of byLength) {
        if (part.length && e.len - part.at(-1).len > Math.max(20, RULES.lengthSlack * e.len)) flush();
        part.push(e);
      }
      flush();
      group = [];
    };
    for (const e of sorted) {
      if (group.length && e.pos - group.at(-1).pos > RULES.positionSlack) close();
      group.push(e);
    }
    close();
  }
  return sites.sort((a, b) => a.pos - b.pos);
}

/** Which form one read shows at a site: the event, the reference form, another change, or nothing usable. */
export function stateAt(read, site) {
  if (read.rs > site.pos - RULES.flank || read.re < site.end + RULES.flank) return null;
  const event = read.events.find((e) => e.type === site.type && Math.abs(e.pos - site.pos) <= RULES.positionSlack
    && Math.abs(e.len - site.len) <= Math.max(20, RULES.lengthSlack * site.len));
  if (event) return { form: 'event', event };
  const other = read.events.some((e) => e.pos <= site.end + 100 && (e.type === 'D' ? e.pos + e.len : e.pos) >= site.pos - 100);
  return { form: other ? 'other' : 'reference' };
}

const slice = (read, from, to) => read.seq.latin1Slice(Math.max(0, from), Math.min(read.seq.length, to));
const inSegment = (site, form) => (site.type === 'I') === (form === 'event');   // does this form carry the segment?

/** Read positions of the junctions of the form a read carries. */
function junctions(read, site, state) {
  if (state.event) {
    return site.type === 'I' ? { left: state.event.qs, right: state.event.qe } : { joined: state.event.qs };
  }
  if (site.type === 'I') return { joined: queryAt(read, site.pos) };
  return { left: queryAt(read, site.pos), right: queryAt(read, site.end) };
}

function commonWords(texts, share) {
  const counts = new Map();
  for (const text of texts) for (const word of wordsOf(text, RULES.k)) counts.set(word, (counts.get(word) ?? 0) + 1);
  return new Map([...counts].filter(([, n]) => n >= Math.max(2, share * texts.length)));
}

/** Segment made of repeats of itself or of its surroundings: a repeat-length change, not a segment. */
export function repeatShare(segment, around) {
  const k = 15;
  const near = wordsOf(around, k);
  const seen = new Set();
  let repeated = 0;
  let total = 0;
  for (let i = 0; i + k <= segment.length; i++) {
    const [word] = wordsOf(segment.slice(i, i + k), k);
    if (!word) continue;
    total++;
    if (near.has(word) || seen.has(word)) repeated++;
    seen.add(word);
  }
  return total ? repeated / total : 1;
}

/** Exact words that identify each junction, and the letters of each chromosome copy beside the site. */
export function describe(site, observations) {
  const reach = RULES.junctionReach;
  // A form is described from the retained copy when it is there, otherwise (controls) from the lost copy.
  const readsOf = (carries) => {
    const of = (copy) => observations.filter((o) => o.copy === copy && o.state.form !== 'other' && inSegment(site, o.state.form) === carries);
    const kept = of('R');
    return (kept.length >= RULES.minFormReads ? kept : of('L')).slice(0, RULES.wordReads);
  };
  const joined = readsOf(false).map((o) => ({ ...o, at: junctions(o.read, site, o.state) })).filter((o) => o.at.joined != null);
  const retained = readsOf(true).map((o) => ({ ...o, at: junctions(o.read, site, o.state) })).filter((o) => o.at.left != null && o.at.right != null);
  if (joined.length < 2 || retained.length < 2) return null;

  const inJoined = new Set(joined.slice(0, 10).flatMap((o) => [...wordsOf(slice(o.read, o.at.joined - RULES.otherFormReach, o.at.joined + RULES.otherFormReach), RULES.k)]));
  const inRetained = new Set(retained.slice(0, 10).flatMap((o) => [...wordsOf(slice(o.read, o.at.left - RULES.otherFormReach, o.at.right + RULES.otherFormReach), RULES.k)]));
  const around = (list, key) => commonWords(list.map((o) => slice(o.read, o.at[key] - reach, o.at[key] + reach)), RULES.wordShare);
  const without = (words, other) => [...words.keys()].filter((w) => !other.has(w));

  const sideText = (o) => {
    const at = junctions(o.read, site, o.state);
    const from = at.joined ?? at.left;
    const to = at.joined ?? at.right;
    return from == null || to == null ? null : `${slice(o.read, from - RULES.markerReach, from)}N${slice(o.read, to, to + RULES.markerReach)}`;
  };
  const side = (copy) => observations.filter((o) => o.copy === copy && o.state.form !== 'other').slice(0, RULES.wordReads).map(sideText).filter(Boolean);
  const [keptSide, lostSide] = [side('R'), side('L')];
  const specific = (own, foreign) => {
    const seen = new Map();
    for (const text of foreign) for (const word of wordsOf(text, RULES.k)) seen.set(word, (seen.get(word) ?? 0) + 1);
    return [...commonWords(own, RULES.wordShare).keys()].filter((w) => (seen.get(w) ?? 0) <= RULES.foreignShare * foreign.length);
  };

  const example = retained[retained.length >> 1];
  return {
    segment: slice(example.read, example.at.left, example.at.right),
    beside: `${slice(example.read, example.at.left - 1000, example.at.left)}N${slice(example.read, example.at.right, example.at.right + 1000)}`,
    words: {
      joined: without(around(joined, 'joined'), inRetained),
      left: without(around(retained, 'left'), inJoined),
      right: without(around(retained, 'right'), inJoined),
      R: keptSide.length >= 5 && lostSide.length >= 5 ? specific(keptSide, lostSide) : [],
      L: keptSide.length >= 5 && lostSide.length >= 5 ? specific(lostSide, keptSide) : []
    }
  };
}

/** Occurrences of every word in the whole reference genome. */
export async function countInGenome(words, fasta) {
  const index = new WordIndex(words, RULES.k);
  const counts = new Uint32Array(index.words.length);
  const bytes = await fs.readFile(fasta);
  // Drop line breaks in place so a word can cross them; contigs stay separated by the header's letters.
  let at = 0;
  let header = false;
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    if (c === 62) { header = true; bytes[at++] = 78; continue; }
    if (c === 10 || c === 13) { header = false; continue; }
    if (!header) bytes[at++] = c > 96 ? c - 32 : c;
  }
  index.scan(bytes, 0, at, (id) => { counts[id]++; });
  return new Map(index.words.map((word, id) => [word, counts[id]]));
}

export async function findSites({ samPath, snpsPath, fasta, snpsSha256 }) {
  const snps = await fs.readFile(snpsPath);
  const sha = createHash('sha256').update(snps).digest('hex');
  if (sha !== snpsSha256) throw new Guard(`Step 1 SNP table has SHA-256 ${sha}`);
  const markers = readMarkers(snps.toString('latin1')).filter((m) => m.pos >= RULES.start - 20000 && m.pos < RULES.stop + 20000);
  const found = await scoreSites({ ...(await loadReads(samPath)), markers, fasta, region: RULES });
  const { table, ...rest } = found;
  return { summary: { stage: 'sites', rules: RULES, snpsSha256: sha, markers: markers.length, ...rest }, table };
}

/**
 * Find and qualify the sites of one stretch of one contig. `exclude` may name a reason to leave a site out.
 */
export async function scoreSites({ reads, copies, markers, fasta, region, exclude = () => null }) {
  const assigned = assignCopies(reads, markers);
  const usable = assigned.R + assigned.L + assigned.mixed;

  const depthAt = (pos) => { let n = 0; for (const read of reads) { if (read.rs > pos) break; if (read.re > pos) n++; } return n; };
  const grid = [];
  for (let pos = region.start; pos < region.stop; pos += 10000) grid.push(depthAt(pos));
  const typical = median(grid);

  const sites = cluster(reads, region);
  const all = [];
  for (const site of sites) {
    const observations = [];
    const tally = { R: { event: 0, reference: 0, other: 0 }, L: { event: 0, reference: 0, other: 0 } };
    for (const read of reads) {
      if (read.rs > site.pos) break;
      if (read.copy !== 'R' && read.copy !== 'L') continue;
      const state = stateAt(read, site);
      if (!state) continue;
      tally[read.copy][state.form]++;
      observations.push({ read, copy: read.copy, state });
    }
    const forms = (copy) => {
      const with_ = site.type === 'I' ? tally[copy].event : tally[copy].reference;
      const without = site.type === 'I' ? tally[copy].reference : tally[copy].event;
      const n = with_ + without;
      return { with: with_, without, n, other: tally[copy].other, share: n ? with_ / n : null };
    };
    const R = forms('R');
    const L = forms('L');
    const reasons = [];
    let kind = null;
    const minor = Math.min(R.with, R.without);
    if (R.n >= RULES.minHaplotypeReads && minor >= RULES.minFormReads && minor / R.n >= RULES.minFormShare) kind = 'candidate';
    else if (R.n >= RULES.minHaplotypeReads && L.n >= RULES.minHaplotypeReads
      && ((R.share >= RULES.fixedShare && L.share <= 1 - RULES.fixedShare) || (R.share <= 1 - RULES.fixedShare && L.share >= RULES.fixedShare))) kind = 'control';
    else reasons.push('neither two forms on the retained copy nor one form per copy');
    if (kind) {
      const excluded = exclude(site);
      if (excluded) reasons.push(excluded);
      for (const [name, copy] of [['retained', R], ['lost', L]]) {
        if (copy.other / Math.max(1, copy.n + copy.other) > RULES.maxOther) reasons.push(`other rearrangements on the ${name} copy`);
      }
      const depth = [depthAt(site.pos - RULES.flank), depthAt(site.end + RULES.flank)].map((d) => d / typical);
      site.depth = depth.map((d) => round(d, 2));
      if (depth.some((d) => d < RULES.depthLow || d > RULES.depthHigh)) reasons.push('unusual depth');
      const detail = describe(site, observations);
      if (!detail) reasons.push('junctions not readable');
      else {
        site.repeatShare = round(repeatShare(detail.segment, detail.beside), 3);
        if (site.repeatShare > RULES.tandemShare) reasons.push('repeat-length change');
        site.segment = detail.segment;
        site.words = detail.words;
      }
    }
    all.push({ ...site, kind, R, L, reasons });
  }

  // Keep only words that identify one place: absent from the reference, or present once.
  const described = all.filter((s) => s.words);
  const genome = await countInGenome(new Set(described.flatMap((s) => Object.values(s.words).flat())), fasta);
  for (const site of described) {
    for (const role of Object.keys(site.words)) site.words[role] = site.words[role].filter((w) => genome.get(w) <= 1);
    for (const role of ['joined', 'left', 'right']) if (site.words[role].length < RULES.minJunctionWords) site.reasons.push(`${role} junction not unique`);
    if (site.words.R.length < RULES.minMarkerWords || site.words.L.length < RULES.minMarkerWords) site.reasons.push('no markers beside the site');
  }

  // Neighbouring sites are read on the same molecules, so each cluster counts once.
  const qualified = all.filter((s) => s.kind && !s.reasons.length);
  for (const kind of ['candidate', 'control']) {
    let locus = 0;
    let end = -Infinity;
    const mine = qualified.filter((s) => s.kind === kind);
    for (const site of mine) {
      if (site.pos - end > RULES.locusGap) locus++;
      end = Math.max(end, site.end);
      site.locus = `${kind}-${locus}`;
    }
    for (const name of new Set(mine.map((s) => s.locus))) {
      mine.filter((s) => s.locus === name).sort((a, b) => b.R.n - a.R.n || a.pos - b.pos)[0].represents = true;
    }
  }
  const loci = (kind) => qualified.filter((s) => s.kind === kind && s.represents).length;
  const problems = [];
  if (assigned.mixed / Math.max(1, usable) > RULES.maxUnassigned) problems.push('long reads do not match the two chromosome copies');
  if (loci('candidate') < RULES.minLoci) problems.push(`${loci('candidate')} candidate loci, ${RULES.minLoci} needed`);
  if (loci('control') < RULES.minControls) problems.push(`${loci('control')} control loci, ${RULES.minControls} needed`);

  const reasonCounts = {};
  for (const s of all) for (const r of s.reasons) reasonCounts[`${s.kind ?? 'none'}: ${r}`] = (reasonCounts[`${s.kind ?? 'none'}: ${r}`] ?? 0) + 1;
  const summary = {
    reads: reads.length, copiesRemoved: copies, assigned, typicalDepth: typical,
    sites: all.length, kinds: Object.fromEntries(['candidate', 'control'].map((k) => [k, {
      found: all.filter((s) => s.kind === k).length, qualified: qualified.filter((s) => s.kind === k).length, loci: loci(k)
    }])),
    reasons: reasonCounts, verdict: problems.length ? 'stop' : 'continue', problems, qualified
  };
  const header = ['start', 'end', 'type', 'length', 'kind', 'locus', 'represents', 'R_with', 'R_without', 'R_other', 'L_with', 'L_without', 'L_other', 'repeat_share', 'reasons'];
  const rows = all.map((s) => [s.pos, s.end, s.type, s.len, s.kind ?? '', s.locus ?? '', s.represents ? 1 : '', s.R.with, s.R.without, s.R.other,
    s.L.with, s.L.without, s.L.other, s.repeatShare ?? '', s.reasons.join('; ')].join('\t'));
  return { ...summary, table: [header.join('\t'), ...rows].join('\n') + '\n' };
}
