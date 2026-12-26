import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { cluster, countInGenome, repeatShare, stateAt } from '../../two-forms/src/sites.js';
import { wordsOf } from '../../two-forms/src/words.js';
import { crossing, depthAt, equalReach } from '../../single-animals/src/place.js';
import { Places, K } from './places.js';
import { LISTS } from './rules.js';

const between = (value, low, high) => value >= low && value <= high;

/** Extra DNA in the molecules of one stretch: rare segments, and ordinary insertions of one chromosome copy. */
export function findExtra({ all, region, typical }) {
  const sites = [];
  const refused = {};
  for (const site of cluster(all, region)) {
    if (site.type !== 'I') continue;
    const some = crossing(all, site).map((m) => ({ m, state: stateAt(m, site) }));
    const [with_, without, other] = ['event', 'reference', 'other'].map((form) => some.filter((s) => s.state.form === form));
    const share = with_.length / (with_.length + without.length);
    const kind = between(share, LISTS.rareLow, LISTS.rareHigh) ? 'segment' : between(share, LISTS.ordinaryLow, LISTS.ordinaryHigh) ? 'ordinary' : null;
    if (!kind) continue;
    const text = (m, from, to) => m.seq.latin1Slice(Math.max(0, from), Math.min(m.seq.length, to));
    const texts = with_.sort((a, b) => a.state.event.len - b.state.event.len).map(({ m, state: { event } }) => text(m, event.qs, event.qe));
    const { m, state: { event } } = with_[with_.length >> 1];
    const beside = `${text(m, event.qs - 1000, event.qs)}N${text(m, event.qe, event.qe + 1000)}`;
    const reason = some.length < LISTS.minMolecules ? 'few molecules'
      : with_.length < LISTS.minFormReads ? 'few molecules with it'
      : other.length > LISTS.maxOther * some.length ? 'other rearrangements'
      : !between(depthAt(all, site.pos) / typical, LISTS.depthLow, LISTS.depthHigh) ? 'unusual depth'
      : repeatShare(texts[texts.length >> 1], beside) > LISTS.tandemShare ? 'repeat-length change'
      : kind === 'segment' && !equalReach(with_.map((s) => s.m), without.map((s) => s.m), site) ? 'unequal reach' : null;
    if (reason) { refused[`${kind}: ${reason}`] = (refused[`${kind}: ${reason}`] ?? 0) + 1; continue; }
    const step = Math.max(1, texts.length / LISTS.textMolecules);
    const seen = new Map();
    for (const t of texts.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step))) for (const w of wordsOf(t, LISTS.k)) seen.set(w, (seen.get(w) ?? 0) + 1);
    const words = [...seen.keys()].filter((w) => seen.get(w) >= LISTS.wordMolecules);
    sites.push({ contig: region.contig, pos: site.pos, len: site.len, kind, with: with_.length, without: without.length, other: other.length, share, segment: texts[texts.length >> 1], words });
  }
  return { sites, refused };
}

/** Counts, for every word, the molecules that hold it at its place, elsewhere, or without any place. */
export function wordCounter(sites) {
  const owner = new Map();
  sites.forEach((s, i) => s.words.forEach((w) => { if (!owner.has(w)) owner.set(w, i); }));
  const owners = [...owner.values()];
  const index = new Places(24);
  [...owner.keys()].forEach((word, id) => index.add(Buffer.from(word, 'latin1'), 0, K, id));
  const counts = new Uint32Array(3 * owners.length);
  const found = new Set();
  let reads = 0;
  /** One alignment file, of which only the molecules that `starts` accepts are read. */
  const read = async (sam, starts) => {
    for await (const line of createInterface({ input: createReadStream(sam, { highWaterMark: 4 << 20 }), crlfDelay: Infinity })) {
      const [, , contig, start, , cigar, , , , seq] = line.split('\t', 10);
      const from = Number(start) - 1;
      if (!starts(contig, from)) continue;
      reads++;
      const text = Buffer.from(seq, 'latin1');
      index.find(text, 0, text.length, (w) => found.add(w));
      if (!found.size) continue;
      let to = from;
      for (const [, n] of cigar.matchAll(/(\d+)[MDN=X]/g)) to += Number(n);
      for (const w of found) {
        const { contig: home, pos } = sites[owners[w]];
        const here = home === contig && pos >= from - 200 && pos <= to + 200;
        counts[3 * w + (here ? 0 : contig === '*' ? 2 : 1)]++;
      }
      found.clear();
    }
  };
  return { read, done: () => ({ reads, counts: [...counts] }) };
}

/** Keep the words that name one place, the sites that still have enough of them, and the pairs of sites that resemble each other. */
export async function lockLists({ sites, counts, fasta }) {
  const words = [...new Set(sites.flatMap((s) => s.words))];
  const owners = new Map();
  for (const s of sites) for (const w of s.words) owners.set(w, (owners.get(w) ?? 0) + 1);
  const genome = await countInGenome(new Set(words), fasta);
  const good = new Set(words.filter((w, i) => {
    const [here, away, loose] = counts.subarray(3 * i, 3 * i + 3);
    return owners.get(w) === 1 && !genome.get(w) && here >= LISTS.wordMolecules && away <= LISTS.maxAway && loose <= here;
  }));
  const kept = sites.map((s) => ({ ...s, words: s.words.filter((w) => good.has(w)) })).filter((s) => s.words.length >= LISTS.minWords);
  const holders = new Map();
  kept.forEach((s, i) => { for (const w of wordsOf(s.segment, LISTS.similarWord)) holders.set(w, [...(holders.get(w) ?? []), i]); });
  const similar = new Set();
  for (const list of holders.values()) for (const [n, i] of list.entries()) for (const j of list.slice(n + 1)) similar.add(`${i} ${j}`);
  return { sites: kept, similar: [...similar], lost: sites.length - kept.length };
}
