// The picture of the test: how often the other species has the same rare segment, and how well the ends fit the pattern of A. vaga.
const [WIDTH, LEFT, RIGHT, LANE] = [760, 250, 700, 24];
const [INK, SOFT, GRID, PAPER, SEGMENT, ORDINARY] = ['#191919', '#666666', '#e4e4e4', '#ffffff', '#257de0', '#f47230'];
const x = (share) => LEFT + (RIGHT - LEFT) * share;
const text = (at, y, words, { color = INK, size = 13, anchor = 'start', weight = 400 } = {}) =>
  `<text x="${at.toFixed(1)}" y="${y.toFixed(1)}" fill="${color}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}">${words}</text>`;
const dot = (at, y) => `<circle cx="${at.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${SEGMENT}" stroke="${PAPER}" stroke-width="2"/>`;
const diamond = (at, y) => `<path d="M${at.toFixed(1)} ${(y - 7).toFixed(1)}l7 7l-7 7l-7 -7z" fill="${ORDINARY}" stroke="${PAPER}" stroke-width="2"/>`;
const percent = (share) => `${(100 * share).toFixed(share && share < 0.01 ? 1 : 0)}%`;
const grid = (from, to, dark) => [0, 0.25, 0.5, 0.75, 1].map((s) => `<line x1="${x(s)}" x2="${x(s)}" y1="${from}" y2="${to}" stroke="${s === dark ? SOFT : GRID}"/>${text(x(s), to + 17, percent(s), { color: SOFT, size: 12, anchor: 'middle' })}`);

/** names: how each species is called in the picture. */
export function draw({ directions, ends, names, title }) {
  const body = [];
  let y = 70;
  body.push(text(20, y, 'The other species has the same segment, rare again', { weight: 600 }), dot(26, y + 22), text(38, y + 26, 'Rare segments', { color: SOFT, size: 12 }), diamond(136, y + 22), text(149, y + 26, 'Ordinary insertions', { color: SOFT, size: 12 }));
  y += 62;
  body.push(...grid(y - 18, y + LANE * 2 * directions.length - 8));
  for (const d of directions) {
    const of = d.ordinaryAgain / d.ordinary;
    body.push(text(20, y + 4, `${names[d.one]} in ${names[d.two]}`), dot(x(d.share), y), text(x(d.share) + 12, y + 4, `${d.again} of ${d.segments}`, { color: SOFT, size: 12 }),
      diamond(x(of), y + LANE), text(x(of) + 12, y + LANE + 4, `${d.ordinaryAgain} of ${d.ordinary}`, { color: SOFT, size: 12 }));
    y += 2 * LANE;
  }
  y += 62;
  body.push(text(20, y, 'The ends of a segment fit the pattern of A. vaga better than those of an ordinary insertion', { weight: 600 }));
  y += 34;
  body.push(...grid(y - 18, y + LANE * ends.length - 8, 0.5));
  for (const e of ends) { body.push(text(20, y + 4, names[e.species]), dot(x(e.wins), y), text(x(e.wins) - 12, y + 4, percent(e.wins), { color: SOFT, size: 12, anchor: 'end' })); y += LANE; }
  body.push(text((LEFT + RIGHT) / 2, y + 28, 'Share of all comparisons. Chance gives 50%', { color: SOFT, size: 12, anchor: 'middle' }));
  const height = y + 48;
  return [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" font-family="system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" role="img">`,
    `<title>${title}</title>`, `<rect width="${WIDTH}" height="${height}" rx="8" fill="${PAPER}"/>`, text(20, 34, title, { size: 17, weight: 600 }), ...body, '</svg>', ''].join('\n');
}
