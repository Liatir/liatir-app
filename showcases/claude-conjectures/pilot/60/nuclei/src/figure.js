// The picture of one decision: how often sites met, against chance, and what one group of nuclei would give.
const [WIDTH, LEFT, RIGHT, TOP, LANE] = [760, 236, 716, 118, 46];
const [INK, SOFT, GRID, PAPER, SEGMENT, ORDINARY] = ['#191919', '#666666', '#e4e4e4', '#ffffff', '#257de0', '#f47230'];
const text = (x, y, words, { color = INK, size = 13, anchor = 'start', weight = 400 } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${color}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}">${words}</text>`;
const dot = (x, y, color) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${color}" stroke="${PAPER}" stroke-width="2"/>`;
const diamond = (x, y) => `<path d="M${x.toFixed(1)} ${(y - 7).toFixed(1)}l7 7l-7 7l-7 -7z" fill="${PAPER}" stroke="${SEGMENT}" stroke-width="2"/>`;

const LANES = [['segment-segment', 'Two rare segments', SEGMENT], ['segment-ordinary', 'A segment and an ordinary one', ORDINARY], ['ordinary-ordinary', 'Two ordinary insertions', ORDINARY]];

export function draw({ verdict, other }) {
  const one = other['segment-segment'];
  const most = 1.06 * Math.max(...LANES.map(([key]) => other[key].ratioLimits[1]), one.together / one.expected);
  const x = (times) => LEFT + ((RIGHT - LEFT) * times) / most;
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => most / s <= 8) ?? 50;
  const bottom = TOP + LANE * LANES.length - 14;
  const height = bottom + 54;
  const marks = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  const grid = marks.map((t) => `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${TOP - 20}" y2="${bottom}" stroke="${GRID}"/>${text(x(t), bottom + 18, String(t), { color: SOFT, size: 12, anchor: 'middle' })}`);
  grid.push(`<line x1="${x(1).toFixed(1)}" x2="${x(1).toFixed(1)}" y1="${TOP - 20}" y2="${bottom}" stroke="${SOFT}"/>`);
  const lanes = LANES.flatMap(([key, name, color], i) => {
    const y = TOP + i * LANE;
    const { met, expected, ratio, ratioLimits: [low, high] } = other[key];
    return [text(20, y - 2, name, { weight: 600 }), text(20, y + 15, `${met} met, ${expected.toFixed(1)} by chance`, { color: SOFT, size: 12 }),
      `<line x1="${x(low).toFixed(1)}" x2="${x(high).toFixed(1)}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="3" stroke-opacity="0.35" stroke-linecap="round"/>`,
      ...(i ? [] : [diamond(x(one.together / one.expected), y)]), dot(x(ratio), y, color)];
  });
  const title = verdict[0].toUpperCase() + verdict.slice(1);
  return [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" font-family="system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" role="img">`,
    `<title>${title}</title>`, `<rect width="${WIDTH}" height="${height}" rx="8" fill="${PAPER}"/>`, text(20, 34, title, { size: 17, weight: 600 }),
    dot(26, 60, SOFT), text(38, 64, 'Found, with 95% limits', { color: SOFT }), diamond(220, 60), text(233, 64, 'Expected if the same few nuclei held all segments', { color: SOFT }),
    ...grid, ...lanes, text((LEFT + RIGHT) / 2, bottom + 40, 'Meetings between different chromosomes, in times of what chance gives (1)', { color: SOFT, size: 12, anchor: 'middle' }), '</svg>', ''].join('\n');
}
