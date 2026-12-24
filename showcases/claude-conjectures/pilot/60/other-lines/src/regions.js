import { AREAS } from './rules.js';
import { median } from './markers.js';

const round = (value, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * Decide from markers alone where each line really lost one chromosome copy, and which copy it kept.
 * `screens` holds the marker counts of every library, in the order of `markers`.
 */
export function qualify({ markers, screens, events, libraryNames }) {
  const typical = {};
  for (const [label, counts] of Object.entries(screens)) typical[label] = median(markers.map((_, i) => counts[2 * i] + counts[2 * i + 1]));
  const read = (label, i) => {
    const [a, b] = [screens[label][2 * i], screens[label][2 * i + 1]];
    const total = a + b;
    return { total, share: b / total, usable: total > 0 && total >= AREAS.depthLow * typical[label] && total <= AREAS.depthHigh * typical[label] };
  };
  const two = ({ usable, share }) => usable && share >= AREAS.hetLow && share <= AREAS.hetHigh;
  const one = ({ usable, share }) => usable && (share <= AREAS.homTail || share >= 1 - AREAS.homTail);
  const original = markers.map((_, i) => two(read('ancestor', i)));   // both letters in the founding clone

  return events.map((event) => {
    const inside = markers.flatMap((m, i) => (original[i] && m.contig === event.contig && m.pos >= event.start && m.pos < event.stop ? [i] : []));
    const windowOf = (pos) => Math.floor((pos - event.start) / AREAS.window);
    const windows = Math.ceil((event.stop - event.start) / AREAS.window);
    const libraries = libraryNames.filter((label) => label !== 'ancestor' && label.split('-')[0] === event.line).map((label) => {
      const cells = Array.from({ length: windows }, () => ({ two: 0, one: 0 }));
      for (const i of inside) {
        const r = read(label, i);
        if (two(r)) cells[windowOf(markers[i].pos)].two++;
        else if (one(r)) cells[windowOf(markers[i].pos)].one++;
      }
      const retention = cells.map((c) => (c.two + c.one >= AREAS.minMarkers ? c.two / (c.two + c.one) : null));
      const lost = retention.map((r) => r !== null && r <= AREAS.lostRetention);
      const totals = inside.filter((i) => lost[windowOf(markers[i].pos)]).map((i) => read(label, i).total);
      const copyRatio = totals.length ? median(totals) / typical[label] : null;
      const problem = lost.filter(Boolean).length * AREAS.window < AREAS.minLost ? 'one copy not lost here'
        : copyRatio < AREAS.copyLow || copyRatio > AREAS.copyHigh ? 'unusual copy number' : null;
      return { label, typicalDepth: typical[label], retention: retention.map((r) => (r === null ? null : round(r))), copyRatio: copyRatio && round(copyRatio), problem, lost };
    });
    const used = libraries.filter((l) => !l.problem);
    const lost = Array.from({ length: windows }, (_, w) => used.length > 0 && used.every((l) => l.lost[w]));
    const kept = inside.flatMap((i) => {
      if (!lost[windowOf(markers[i].pos)]) return [];
      const reads = used.map((l) => read(l.label, i));
      if (!reads.every(one) || new Set(reads.map((r) => r.share > 0.5)).size !== 1) return [];
      const [a, b] = [markers[i].a.charCodeAt(0), markers[i].b.charCodeAt(0)];
      return [{ pos: markers[i].pos, kept: reads[0].share > 0.5 ? b : a, lost: reads[0].share > 0.5 ? a : b }];
    });
    const length = lost.filter(Boolean).length * AREAS.window;
    return {
      ...event, usable: length >= AREAS.minLost, lostLength: length, lost, markersInClone: inside.length, markers: kept,
      used: used.map((l) => l.label), libraries: libraries.map(({ lost: _, ...l }) => l)
    };
  });
}

/** Why a site is left out: it must lie in windows lost in every library used, away from their edges. */
export function outside(event) {
  return (site) => {
    const first = Math.floor((site.pos - AREAS.edge - event.start) / AREAS.window);
    const last = Math.floor((site.end + AREAS.edge - event.start) / AREAS.window);
    for (let w = first; w <= last; w++) if (!event.lost[w]) return 'outside the lost windows';
    return null;
  };
}
