import { stratifiedP } from '../../other-lines/src/decide.js';
import { median } from '../../other-lines/src/markers.js';
import { align, reverse } from './letters.js';
import { PLACES, DECISION } from './rules.js';

const count = (rows, test) => rows.filter(test).length;
const share = (n, all) => (all ? n / all : 0);

/** The segment is on a few molecules of a chromosome copy, and the rarer form on both. */
export const isRare = (site) => site.kind === 'candidate' && ['A', 'B'].every((c) => !site.tally[c].n || site.tally[c].with / site.tally[c].n <= DECISION.maxRare);

/** Two segments with similar lengths and letters. */
export function compareSegments(one, two, strand) {
  if (Math.min(one.length, two.length) < DECISION.minLength * Math.max(one.length, two.length)) return null;
  const seen = align(one, strand === '+' ? two : reverse(two));
  return seen.same >= DECISION.minSame ? seen : null;
}

/** What the other species shows at the place of one site: the same segment rare again, on one chromosome copy, whole in its genome, or nothing. */
export function lookThere({ site, places, there, genomeThere }) {
  let best = { shows: 'nothing' };
  for (const place of places) {
    const near = there.filter((s) => s.contig === place.contig && Math.abs(s.pos - place.pos) <= PLACES.slack + (s.type === 'D' ? place.extra : 0));
    for (const other of near) {
      const same = compareSegments(site.segment, other.segment, place.strand);
      if (!same) continue;
      const shows = isRare(other) ? 'rare again' : other.kind === 'candidate' ? 'both forms, not rare' : 'ordinary difference';
      if (shows === 'rare again' || best.shows === 'nothing') best = { shows, changed: same.changed / (same.equal + same.changed), different: place.different, theirShare: other.pooled, theirLength: other.len };
      if (shows === 'rare again') return best;
    }
    if (best.shows === 'nothing' && place.extra >= DECISION.minLength * site.len) {
      const same = compareSegments(site.segment, genomeThere(place), place.strand);
      if (same) best = { shows: 'whole in the genome', changed: same.changed / (same.equal + same.changed), different: place.different };
    }
  }
  return best;
}

/** One direction: the sites of one species, looked up in the other. */
export function direction({ one, two, rows }) {
  const of = (kind) => rows.filter((r) => r.kind === kind && r.compared);
  const [segments, ordinary] = [of('candidate'), of('control')];
  const again = (list) => count(list, (r) => r.shows === 'rare again');
  const shared = segments.filter((r) => r.shows === 'rare again');
  const change = { segment: median(shared.map((r) => r.changed)), beside: median(shared.map((r) => r.different)) };
  return { one, two, segments: segments.length, again: again(segments), share: share(again(segments), segments.length), ordinary: ordinary.length, ordinaryAgain: again(ordinary),
    moved: count(segments, (r) => r.moved), change, p: stratifiedP([{ a: again(segments), n: segments.length, c: again(ordinary), m: ordinary.length }]),
    shows: Object.fromEntries([['candidate', segments], ['control', ordinary]].map(([kind, list]) => [kind, list.reduce((n, r) => ({ ...n, [r.shows]: (n[r.shows] ?? 0) + 1 }), {})])) };
}

/** The verdict on two species, from both directions. */
export function decide(directions) {
  if (directions.some((d) => d.segments < DECISION.minPlaces || d.ordinary < DECISION.minPlaces)) return 'unresolved: too few places can be compared';
  if (directions.some((d) => share(d.ordinaryAgain, d.ordinary) > DECISION.controlMax)) return 'unresolved: ordinary insertions look the same';
  if (directions.every((d) => d.share <= DECISION.young)) return 'the segments are younger than the split between the species';
  if (directions.every((d) => d.share >= DECISION.old && d.p < DECISION.alpha)) {
    return directions.every((d) => d.change.segment >= DECISION.minChange * d.change.beside) ? 'the segments are as old as the split between the species, and rare in both'
      : 'unresolved: the segments changed less than the letters beside them';
  }
  return 'unresolved: between the two';
}
