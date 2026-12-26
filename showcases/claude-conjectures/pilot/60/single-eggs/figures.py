#!/usr/bin/env python3
"""Side numbers of the README and the public figure, from results/ only. usage: python figures.py [OUT.svg]

The amounts are computed here again, without the code of the Plugin or of beside.mjs.
"""
import gzip, json, sys
from pathlib import Path
from statistics import median, quantiles

here = Path(__file__).parent / 'results'
load = lambda name: json.loads(gzip.decompress((here / f'{name}.json.gz').read_bytes()))
decided = load('decide')['sites']
founding = {(s['contig'], s['pos'], s['kind']): c for s, c in zip(load('lock')['sites'], load('count-ancestor')['counts'])}
order = [(s['contig'], s['pos'], s['kind']) for s in decided if s['line'] == decided[0]['line']]      # the confirmed places, as every count lists them
gone = {(s['line'], s['contig'], s['pos'], s['kind']) for s in decided if s['lost']}


def share(c):
    ends = c['left'] + c['right']
    whole = ends + 2 * c['joined']
    return (ends / whole if whole else 0), whole / 2


rows = []
labels = [file.name[len('count-'):-len('.json.gz')].split('-') for file in here.glob('count-*-*.json.gz')]
for line, generation in sorted(labels, key=lambda l: (l[0], int(l[1].rstrip('b')), l[1])):
    label = f'{line}-{generation}'
    amounts = {'candidate': [], 'control': []}
    for key, c in zip(order, load(f'count-{label}')['counts']):
        (then, _), (now, fragments) = share(founding[key]), share(c)
        if (line, *key) not in gone and (fragments * then >= 6 if key[2] == 'candidate' else fragments >= 20):
            amounts[key[2]].append(now / then)
    if len(amounts['candidate']) < 20:
        print(f'{label}: {len(amounts["candidate"])} places with segments, too few')
        continue
    low, middle, high = quantiles(amounts['candidate'], n=4)
    still = median(amounts['control'])
    rows.append((line, generation, low, middle, high, still))
    print(f'{label}: segments {middle:.2f} times the founding amount (middle half {low:.2f}–{high:.2f}, {len(amounts["candidate"])} places, '
          f'{sum(a > 1 for a in amounts["candidate"])} rose), ordinary differences {still:.2f} ({len(amounts["control"])} places)')
print(f'{len(rows)} samples: segments {min(r[3] for r in rows):.2f}–{max(r[3] for r in rows):.2f}, ordinary differences {min(r[5] for r in rows):.2f}–{max(r[5] for r in rows):.2f}')

if len(sys.argv) > 1:
    WIDTH, LEFT, RIGHT, TOP, LANE, MOST = 760, 150, 716, 118, 19, 3.5
    INK, SOFT, GRID, BAND, PAPER, SEGMENT, ORDINARY = '#191919', '#666666', '#e4e4e4', '#f3f5f8', '#ffffff', '#257de0', '#f47230'
    x = lambda amount: LEFT + (RIGHT - LEFT) * amount / MOST
    text = lambda at, y, words, color=INK, size=13, anchor='start', weight=400: f'<text x="{at:.1f}" y="{y:.1f}" fill="{color}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}">{words}</text>'
    dot = lambda at, y: f'<circle cx="{at:.1f}" cy="{y:.1f}" r="5" fill="{SEGMENT}" stroke="{PAPER}" stroke-width="1"/>'
    diamond = lambda at, y: f'<path d="M{at:.1f} {y - 5.5:.1f}l5.5 5.5l-5.5 5.5l-5.5 -5.5z" fill="{ORDINARY}" stroke="{PAPER}" stroke-width="1"/>'
    body, y, last = [], TOP, None
    for line, generation, low, middle, high, still in rows:
        if line != last:
            y += 5 if last else 0
            body.append(text(20, y + 4, line, size=12, weight=600))
            last = line
        body += [text(LEFT - 16, y + 4, generation.rstrip('b'), SOFT, 12, 'end'),
                 f'<line x1="{x(low):.1f}" x2="{x(high):.1f}" y1="{y:.1f}" y2="{y:.1f}" stroke="{SEGMENT}" stroke-width="3" stroke-opacity="0.35" stroke-linecap="round"/>', diamond(x(still), y), dot(x(middle), y)]
        y += LANE
    bottom = y - 6
    names = {0: 'None', 1: 'The same', 2: 'Twice', 3: 'Three times'}
    grid = [f'<rect x="{x(0.4):.1f}" y="{TOP - 14}" width="{x(2.5) - x(0.4):.1f}" height="{bottom - TOP + 14:.0f}" fill="{BAND}"/>']
    grid += [f'<line x1="{x(a):.1f}" x2="{x(a):.1f}" y1="{TOP - 14}" y2="{bottom:.1f}" stroke="{SOFT if a == 1 else GRID}"/>' + text(x(a), bottom + 18, words, SOFT, 12, 'middle') for a, words in names.items()]
    title = 'In each sample the segments move together, and ordinary differences stay still'
    key = [dot(25, 60), text(36, 64, 'DNA segments: middle place, with the middle half of the places', SOFT), diamond(445, 60), text(457, 64, 'Ordinary differences: middle place', SOFT),
           text(20, 92, 'Line', SOFT, 12), text(LEFT - 16, 92, 'Generation', SOFT, 12, 'end')]
    height = bottom + 68
    Path(sys.argv[1]).write_text('\n'.join([
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height:.0f}" width="{WIDTH}" height="{height:.0f}" font-family="system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" role="img">',
        f'<title>{title}</title>', f'<rect width="{WIDTH}" height="{height:.0f}" rx="8" fill="{PAPER}"/>', text(20, 34, title, size=17, weight=600), *key, *grid, *body,
        text((LEFT + RIGHT) / 2, bottom + 38, 'Share of DNA molecules that carry the segment, against the founding culture', SOFT, 12, 'middle'),
        text((LEFT + RIGHT) / 2, bottom + 56, 'Shaded: counted as the same share, within 2.5 times', SOFT, 12, 'middle'), '</svg>', '']), encoding='utf-8', newline='\n')
