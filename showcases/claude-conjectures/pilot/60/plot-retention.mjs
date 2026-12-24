// Draw only exported Liatir values. The Plugin alone determines the verdict.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../../validation/60/primary/', import.meta.url);
const read = file => readFileSync(new URL(file, dir), 'utf8');
const { rules, contigLength } = JSON.parse(read('markers.json'));
const [header, ...lines] = read('markers.tsv').trim().split('\n');
const keys = header.trim().split('\t');
const rows = lines.map(line => {
  const values = line.trimEnd().split('\t');
  return Object.fromEntries(keys.map((key, i) => [key, values[i] ? Number(values[i]) : NaN]));
});
if (rows.length !== 139 || rows.at(-1).end !== contigLength || rules.window !== 100000) throw Error('Unexpected marker table');
const ink = '#163044', accent = '#a14415', teal = '#00786c', grey = '#476072';
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="678" viewBox="0 0 1160 678" font-family="Arial, Helvetica, sans-serif">',
  '<title>Chromosome 6 marker retention at both ends in D5C3</title>',
  '<desc>Both samples retain two DNA letters at all classifiable markers at each tip. Variation drops farther inside the chromosome. The predefined terminal test fails.</desc>',
  '<rect width="100%" height="100%" fill="white"/>'
];
const text = (x, y, label, size = 15, fill = grey, weight = 400, anchor = 'start') =>
  svg.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`);
const line = (x, y, w, color, dash = '') =>
  svg.push(`<path d="M${x} ${y}h${w}" stroke="${color}" stroke-width="1.3" ${dash}/>`);
text(38, 36, 'LIATIR    /    ADINETA VAGA     •     CHROMOSOME 6     /     PRIMARY TEST', 14, teal, 700);
text(38, 78, 'Both chromosome tips retain variation in both samples', 31, ink, 700);
text(38, 110, 'Share of classifiable comparison markers with two common DNA letters in D5C3. Each bar spans up to 100,000 bases.', 17);
const panels = [{ x: 208, start: 0, stop: 36, title: 'First 3.6 million bases' },
  { x: 986, start: 133, stop: 139, title: 'Last 0.59 million' }];
const step = 20, height = 145;
for (const {x, start, stop, title} of panels) {
  text(x, 149, title, 16, ink, 700);
  const width = (rows[stop - 1].end - rows[start].start) / rules.window * step;
  for (const [j, generation] of [45, 81].entries()) {
    const bottom = 311 + j * 196;
    if (start === 0) {
      text(38, bottom - 81, 'D5C3', 20, ink, 700);
      text(38, bottom - 57, 'Generation ' + generation);
    }
    for (const percent of [0, 10, 50, 100]) {
      const y = bottom - height * percent / 100;
      if (start === 0) text(x - 9, y + 4, percent + '%', 13, percent === 10 ? accent : grey, 400, 'end');
      line(x, y, width, '#d6e0e3');
    }
    for (const [i, row] of rows.slice(start, stop).entries()) {
      const value = row['retention_D5C3-' + generation];
      if (!Number.isFinite(value) || row.markers < rules.minMarkers) throw Error('Missing retention or too few markers');
      const h = Math.round(height * value * 100) / 100;
      const w = step * (row.end - row.start) / rules.window - 3;
      svg.push(`<rect x="${x + i*step + 1.5}" y="${bottom - h}" width="${w}" height="${h}" fill="${value > rules.lostRetention ? accent : teal}"/>`);
    }
    line(x, bottom - height * rules.lostRetention, width, ink, 'stroke-dasharray="5 4"');
  }
  for (const mb of start === 0 ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.6] : [13.3, 13.89])
    text(x + (mb * 1e6 - rows[start].start) / rules.window * step, 535, mb, 14, grey, 400, 'middle');
}
text(38, 535, 'Position (Mb)', 15, ink, 700);
text(38, 577, 'Above 10%', 16, accent, 700);
text(170, 577, 'At or below 10%', 16, teal, 700);
text(354, 577, 'The dashed line marks the limit fixed before mapping. The center of the chromosome is omitted.', 15);
text(38, 613, 'Comparison markers show two common letters in both H3C4 samples. The fraction excludes uncertain D5C3 calls.', 16);
text(38, 643, 'CP075497.1    •    Mb = million bases    •    The final window spans 93,210 bases. DNA excision remains untested.', 15);
svg.push('</svg>');
writeFileSync(new URL('retention.svg', dir), svg.join('\n') + '\n');
