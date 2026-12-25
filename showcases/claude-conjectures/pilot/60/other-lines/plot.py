#!/usr/bin/env python3
"""Draw the public figure from results/decide-follow-up.json.gz only. usage: python plot.py OUT.svg"""
import gzip, json, sys
from pathlib import Path

rows = json.loads(gzip.decompress((Path(__file__).parent / 'results/decide-follow-up.json.gz').read_bytes()))['rows']
PLACES = [
    ('New lines, chosen in advance', None),
    ('D2B3, chromosome 1', lambda r: r['group'] == 'primary' and r['line'] == 'D2B3'),
    ('H4A4, chromosome 3', lambda r: r['group'] == 'primary' and r['line'] == 'H4A4'),
    ('Four lines with few places', lambda r: r['group'] == 'primary' and r['line'] not in ('D2B3', 'H4A4')),
    ('Reported apart', None),
    ('D2B3, chromosome 6', lambda r: r['group'] == 'same stretch'),
    ('D5C3, chromosome 1', lambda r: r['group'] == 'same line'),
    ('D5C3, chromosome 6 (seen first)', lambda r: r['group'] == 'repeat'),
]
KINDS = [('candidate', '#257de0', 'Candidates'), ('control', '#f47230', 'Ordinary differences (controls)')]
WIDTH, LEFT, RIGHT, TOP, LANE, MOST = 760, 236, 730, 96, 26, 50
INK, SOFT, GRID, PAPER = '#191919', '#666666', '#e4e4e4', '#ffffff'
x = lambda share: LEFT + (RIGHT - LEFT) * share / MOST


def rarer(c):
    """Share of fragments with the rarer form. A segment counts only as far as both of its ends are seen, as in the rules."""
    segment = min(c['left'], c['right'])
    return 100 * min(segment, c['joined']) / (segment + c['joined'])


def counts_by_depth(r):
    """Whether a candidate has reads enough to judge, whatever it shows (README, correction of the count)."""
    return r['kind'] == 'control' or all((c['joined'] + (c['left'] + c['right']) / 2) * r['discoveryMinor'] >= 6 for c in r['counts'].values())


def spread(shares):
    """Height of each dot, as near its lane as it can sit without covering another."""
    placed = []
    for s in shares:
        up = next(u for u in (0, *(sign * step for step in range(1, 20) for sign in (-1, 1)))
                  if all((x(s) - at) ** 2 + (u - other) ** 2 >= 81 for at, other in placed))
        placed.append((x(s), up))
    return [up for _, up in placed]


def text(at, y, words, color=INK, size=13, anchor='start', weight=400):
    return f'<text paint-order="stroke" stroke="{PAPER}" stroke-width="4" x="{at:.1f}" y="{y:.1f}" fill="{color}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}">{words}</text>'


body, y = [], TOP
for name, wanted in PLACES:
    if wanted is None:
        y += 14
        body.append(text(20, y + 4, name, SOFT, 12, weight=600))
        y += 26
        continue
    body.append(text(20, y + LANE / 2 + 5, name))
    for kind, color, _ in KINDS:
        mine = [r for r in rows if r['kind'] == kind and wanted(r) and counts_by_depth(r)]
        shares = sorted(min(rarer(c) for c in r['counts'].values()) for r in mine)
        # Loci within a dot or so of zero are drawn as one dot with their number, or they would hide one another.
        zero, seen = [s for s in shares if s < 1.5], [s for s in shares if s >= 1.5]
        body += [f'<circle cx="{x(s):.1f}" cy="{y + up:.1f}" r="4.5" fill="{color}" stroke="{PAPER}" stroke-width="1"/>' for s, up in zip(seen, spread(seen))]
        if zero:
            body.append(f'<circle cx="{x(0):.1f}" cy="{y}" r="4.5" fill="{color}" stroke="{PAPER}" stroke-width="1"/>')
            body.append(text(x(0) + 10, y + 4, f'{len(zero)} of {len(shares)} near zero', SOFT, 12))
        y += LANE
    y += 10
bottom = y - 8
grid = [f'<line x1="{x(s):.1f}" x2="{x(s):.1f}" y1="{TOP + 22}" y2="{bottom}" stroke="{GRID}"/>' + text(x(s), bottom + 18, f'{s}%', SOFT, 12, 'middle')
        for s in range(0, MOST + 1, 10)]
key, at = [], 20
for _, color, label in KINDS:
    key.append(f'<circle cx="{at + 5}" cy="64" r="5" fill="{color}"/>' + text(at + 16, 68, label, SOFT))
    at += 110
height = bottom + 52
print_title = 'After a chromosome copy is lost, candidates keep both versions'
Path(sys.argv[1]).write_text('\n'.join([
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height:.0f}" width="{WIDTH}" height="{height:.0f}" '
    'font-family="system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" role="img">',
    f'<title>{print_title}</title>', f'<rect width="{WIDTH}" height="{height:.0f}" rx="8" fill="{PAPER}"/>',
    text(20, 34, print_title, size=17, weight=600), *key, *grid, *body,
    text((LEFT + RIGHT) / 2, bottom + 38, 'DNA fragments with the rarer version, one dot per place', SOFT, 12, 'middle'), '</svg>', '']), encoding='utf-8', newline='\n')
