import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { RULES } from './rules.js';
import { Guard } from '../../plugin/src/tools.js';

/** Walk one SAM record into matched blocks and noted insertions and deletions. */
function parsePiece(cols) {
  let r = Number(cols[3]) - 1;
  let q = 0;
  const blocks = [];
  const events = [];
  let start = null;
  for (const [, size, op] of cols[5].matchAll(/(\d+)([MIDNSHP=X])/g)) {
    const n = Number(size);
    if (op === 'H') throw new Guard('Hard-clipped alignment: the long reads need minimap2 -Y');
    if (op === 'S') { q += n; continue; }
    if (start === null) start = { r, q };
    if (op === 'M' || op === '=' || op === 'X') {
      const last = blocks.at(-1);
      if (last && last.r + last.n === r && last.q + last.n === q) last.n += n;
      else blocks.push({ r, q, n });
      r += n; q += n;
    } else if (op === 'I') {
      if (n >= RULES.minNoted) events.push({ type: 'I', pos: r, len: n, qs: q, qe: q + n });
      q += n;
    } else {
      if (n >= RULES.minNoted) events.push({ type: 'D', pos: r, len: n, qs: q, qe: q });
      r += n;
    }
  }
  const last = blocks.at(-1);
  return { rs: start.r, qs: start.q, re: last.r + last.n, qe: last.q + last.n, blocks, events };
}

/**
 * Join the pieces of one read that continue each other on the same strand. A gap in the read or in
 * the reference between two pieces is the same event a single alignment writes as an insertion or deletion.
 */
export function joinPieces(pieces) {
  const chains = [];
  for (const piece of pieces.sort((a, b) => a.qs - b.qs)) {
    const chain = chains.at(-1);
    if (chain) {
      let refGap = piece.rs - chain.re;
      let readGap = piece.qs - chain.qe;
      if (readGap < 0) { refGap -= readGap; readGap = 0; }   // letters aligned on both sides count once
      const len = Math.abs(refGap - readGap);
      if (piece.re > chain.re && refGap > -100 && len <= RULES.maxEvent * 2 && Math.min(Math.abs(refGap), readGap) <= 100) {
        if (len >= RULES.minNoted) {
          chain.events.push(refGap > readGap
            ? { type: 'D', pos: chain.re, len, qs: chain.qe, qe: chain.qe + readGap }
            : { type: 'I', pos: chain.re + Math.min(0, refGap), len, qs: chain.qe + Math.min(0, refGap), qe: Math.max(piece.qs, chain.qe) });
        }
        chain.blocks.push(...piece.blocks);
        chain.events.push(...piece.events);
        chain.re = piece.re; chain.qe = piece.qe; chain.aligned += piece.re - piece.rs;
        continue;
      }
    }
    chains.push({ ...piece, blocks: [...piece.blocks], events: [...piece.events], aligned: piece.re - piece.rs });
  }
  const best = chains.sort((a, b) => b.aligned - a.aligned)[0];
  best.blocks.sort((a, b) => a.r - b.r);
  return best;
}

/** Read position aligned to a reference position, or null inside a gap. */
export function queryAt(read, pos) {
  let lo = 0;
  let hi = read.blocks.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const block = read.blocks[mid];
    if (pos < block.r) hi = mid - 1;
    else if (pos >= block.r + block.n) lo = mid + 1;
    else return block.q + pos - block.r;
  }
  return null;
}

/** Every long read of a SAM file, joined and grouped by contig. */
export async function readAll(samPath, contig = null) {
  const groups = new Map();
  for await (const line of createInterface({ input: createReadStream(samPath, { highWaterMark: 4 << 20 }), crlfDelay: Infinity })) {
    if (!line || line[0] === '@') continue;
    const cols = line.split('\t', 11);
    if ((contig && cols[2] !== contig) || cols[9] === '*') continue;
    const strand = Number(cols[1]) & 16 ? '-' : '+';
    const key = `${cols[0]}${strand}${cols[2]}`;
    let group = groups.get(key);
    if (!group) groups.set(key, group = { name: cols[0], contig: cols[2], seq: Buffer.from(cols[9], 'latin1'), pieces: [] });
    group.pieces.push(parsePiece(cols));
  }
  const byContig = new Map();
  for (const { name, contig: on, seq, pieces } of groups.values()) {
    if (!byContig.has(on)) byContig.set(on, new Map());
    const byName = byContig.get(on);
    const read = { name, seq, ...joinPieces(pieces) };
    if (!(byName.get(name)?.aligned >= read.aligned)) byName.set(name, read);
  }
  return new Map([...byContig].map(([on, byName]) => [on, [...byName.values()]]));
}

/** Load the long reads of the test stretch. Reads with identical ends are copies of one molecule. */
export async function loadReads(samPath, contig = RULES.contig) {
  const reads = [];
  const ends = new Set();
  let copies = 0;
  for (const read of (await readAll(samPath, contig)).get(contig) ?? []) {
    const key = `${read.rs}:${read.re}`;
    if (ends.has(key)) { copies++; continue; }
    ends.add(key);
    reads.push(read);
  }
  reads.sort((a, b) => a.rs - b.rs);
  return { reads, copies };
}

/** Assign each read to the copy D5C3 retained (R) or lost (L) from the markers it covers. */
export function assignCopies(reads, markers) {
  const tally = { R: 0, L: 0, mixed: 0, few: 0 };
  let first = 0;
  for (const read of reads) {
    while (first < markers.length && markers[first].pos < read.rs) first++;
    let kept = 0;
    let lost = 0;
    let b = 0;
    for (let m = first; m < markers.length && markers[m].pos < read.re; m++) {
      const { pos } = markers[m];
      while (b < read.blocks.length && read.blocks[b].r + read.blocks[b].n <= pos) b++;
      const block = read.blocks[b];
      if (!block) break;
      if (pos < block.r) continue;
      const base = read.seq[block.q + pos - block.r];
      if (base === markers[m].kept) kept++;
      else if (base === markers[m].lost) lost++;
    }
    const share = kept / (kept + lost);
    read.copy = kept + lost < RULES.minReadMarkers ? 'few'
      : share >= RULES.haplotypeAgreement ? 'R' : share <= 1 - RULES.haplotypeAgreement ? 'L' : 'mixed';
    tally[read.copy]++;
  }
  return tally;
}
