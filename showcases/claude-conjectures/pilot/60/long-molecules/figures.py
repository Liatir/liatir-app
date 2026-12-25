#!/usr/bin/env python3
"""Side figures of the README, from results/ only, and the public figure. usage: python figures.py [OUT.svg]"""
import gzip, json, sys
from math import comb
from pathlib import Path
from statistics import median

here = Path(__file__).parent
load = lambda name: json.loads(gzip.decompress((here / 'results' / f'{name}.json.gz').read_bytes()))
CHROMOSOME = {'CP075493.1': 1, 'CP075495.1': 2, 'CP075492.1': 3, 'CP075496.1': 4, 'CP075494.1': 5, 'CP075497.1': 6}
FALSE_SITE = 13321529      # its carriers all begin beside the site: another piece of DNA, see README
sites, decided = load('sites')['sites'], load('decide')
places = [p for n in (1, 2) for p in load(f'molecules-nanopore-{n}')['places']]
short = {r['pos']: r['sum'] for r in json.loads(gzip.decompress((here / '../one-copy/results/decide-follow-up.json.gz').read_bytes()))['rows'] if r['line'] == 'P500_C18_E3'}


def differ(a, n, c, m):
    """Two-sided exact test of a of n against c of m."""
    k, weight = a + c, lambda x: comb(n, x) * comb(m, a + c - x)
    ways = [weight(x) for x in range(max(0, k - m), min(n, k) + 1)]
    return sum(w for w in ways if w <= weight(a)) / comb(n + m, k)


rows, rare_molecules, reaching = [], set(), set()
for s in (s for s in sites if s['kind'] == 'candidate'):
    index = [x for x in sites if x['event'] == s['event']].index(s)
    mine = [(p['event'], r) for p in places if p['event'] == s['event'] for r in p['rows']]
    form = {f: [r for _, r in mine if r['forms'][index] == f] for f in '10'}
    ends = {f: sum(s['pos'] - r['start'] >= 3000 and r['end'] - s['end'] >= 3000 for r in form[f]) / len(form[f]) for f in '10'}
    have, lack, R = len(form['1']), len(form['0']), s['R']
    rows.append(dict(s, have=have, lack=lack, share=100 * have / (have + lack), before=100 * R['with'] / R['n'], p=differ(R['with'], R['n'], have, have + lack)))
    c = short.get(s['pos'])
    old = 100 * (c['left'] + c['right']) / (c['left'] + c['right'] + 2 * c['joined']) if c else None
    print(f"{CHROMOSOME[s['contig']]}: {s['pos'] + 1:,} length {s['len']}{'' if s.get('represents') else ' (same locus as a neighbour)'}: founding {R['with']} of {R['n']} = {rows[-1]['before']:.0f}%, "
          f"short reads {'-' if old is None else f'{old:.0f}%'}, molecules {have} with / {lack} without = {rows[-1]['share']:.0f}%, exact p {rows[-1]['p']:.2g}; reach 3,000 letters past both sides: with {ends['1']:.0%}, without {ends['0']:.0%}")
    if s['pos'] != FALSE_SITE and min(have, lack) < 0.15 * (have + lack):
        rare_molecules |= {r['name'] for r in form['1' if have < lack else '0']}
real = [r for r in rows if r['pos'] != FALSE_SITE]
print(f"sites with p > 0.05 between the two cultures: {sum(r['p'] > 0.05 for r in real)} of {len(real)}")
few = [r for r in real if min(r['have'], r['lack']) < 0.15 * (r['have'] + r['lack'])]
print(f"founding culture, reads with the rarer form at the {len(few)} sites where it is under 15%: "
      + ', '.join(f"{sum(r[c]['with' if r['have'] < r['lack'] else 'without'] for r in few)} on the {name} copy" for c, name in (('R', 'kept'), ('L', 'lost'))))
print(f"distinct molecules of the kept copy with a rarer form, at sites where it is under 15%: {len(rare_molecules)}")
copies = {k: sum(p['assigned'][k] for p in places) for k in ('R', 'L', 'mixed', 'few')}
print('all molecules of the lost stretches by copy:', copies, '| reaching across a site, lost copy:', sum(p['others']['L'] for p in places))
deciding = [l for l in decided['loci'] if l['pos'] != FALSE_SITE and l['counts']]
tables = [[sum(l['event'] == e and l['kind'] == k for l in deciding) for k in ('candidate', 'control')] for e in {l['event'] for l in deciding}]
chance = 1
for n, m in tables:
    chance /= comb(n + m, n)       # every candidate and no control has both forms
print(f"without the false site: {sum(l['both'] for l in deciding if l['kind'] == 'candidate')} of {sum(n for n, _ in tables)} candidates, "
      f"{sum(l['both'] for l in deciding if l['kind'] == 'control')} of {sum(m for _, m in tables)} controls, p = {chance:.2g}")
print('controls, rarer form:', ', '.join(f"{l['pos'] + 1:,} {min(l['withSegment'], l['without'])} of {l['withSegment'] + l['without']}" for l in deciding if l['kind'] == 'control' and min(l['withSegment'], l['without'])))

if len(sys.argv) > 1:
    WIDTH, LEFT, RIGHT, TOP, LANE = 760, 236, 716, 110, 28
    INK, SOFT, GRID, PAPER, BEFORE, AFTER = '#191919', '#666666', '#e4e4e4', '#ffffff', '#257de0', '#f47230'
    x = lambda share: LEFT + (RIGHT - LEFT) * share / 100
    text = lambda at, y, words, color=INK, size=13, anchor='start', weight=400: (f'<text paint-order="stroke" stroke="{PAPER}" stroke-width="4" x="{at:.1f}" y="{y:.1f}" '
                                                                                f'fill="{color}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}">{words}</text>')
    dot = lambda at, y: f'<circle cx="{at:.1f}" cy="{y}" r="5" fill="{BEFORE}" stroke="{PAPER}" stroke-width="1"/>'
    diamond = lambda at, y: f'<path d="M{at:.1f} {y - 6.5}l6.5 6.5l-6.5 6.5l-6.5 -6.5z" fill="{AFTER}" stroke="{PAPER}" stroke-width="1"/>'
    body, y = [], TOP
    for r in sorted(real, key=lambda r: (CHROMOSOME[r['contig']], r['pos'])):
        near = 4 if abs(r['before'] - r['share']) < 3.5 else 0       # marks that would hide one another are set apart
        if not near:
            body.append(f'<line x1="{x(r["before"]):.1f}" x2="{x(r["share"]):.1f}" y1="{y}" y2="{y}" stroke="{SOFT}" stroke-width="2"/>')
        body += [text(20, y + 4, f"Chromosome {CHROMOSOME[r['contig']]}, {r['pos'] + 1:,}"), dot(x(r['before']), y - near), diamond(x(r['share']), y + near)]
        y += LANE
    bottom = y - 8
    grid = [f'<line x1="{x(s):.1f}" x2="{x(s):.1f}" y1="{TOP - 16}" y2="{bottom}" stroke="{INK if s in (0, 100) else GRID}"/>' + text(x(s), bottom + 18, f'{s}%', SOFT, 12, 'middle') for s in range(0, 101, 20)]
    title = 'After a single egg, most places show the same share as before'
    key = [dot(25, 62), text(36, 66, 'Founding strain, another culture', SOFT), diamond(261, 62), text(273, 66, 'Line grown from one egg, one chromosome copy left', SOFT)]
    height = bottom + 74
    Path(sys.argv[1]).write_text('\n'.join([
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height:.0f}" width="{WIDTH}" height="{height:.0f}" font-family="system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" role="img">',
        f'<title>{title}</title>', f'<rect width="{WIDTH}" height="{height:.0f}" rx="8" fill="{PAPER}"/>', text(20, 34, title, size=17, weight=600), *key, *grid, *body,
        text((LEFT + RIGHT) / 2, bottom + 38, 'DNA molecules that carry the segment', SOFT, 12, 'middle'),
        text((LEFT + RIGHT) / 2, bottom + 58, 'Simple inheritance from one egg would leave 0% or 100%', SOFT, 12, 'middle'), '</svg>', '']), encoding='utf-8', newline='\n')
