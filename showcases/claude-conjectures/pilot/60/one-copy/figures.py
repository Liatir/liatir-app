#!/usr/bin/env python3
"""Side figures of the README, from results/ only. usage: python figures.py"""
import gzip, json
from pathlib import Path
from statistics import median

here = Path(__file__).parent
load = lambda name: json.loads(gzip.decompress((here / 'results' / f'{name}.json.gz').read_bytes()))
rows = load('decide-follow-up')['rows']
candidates = [r for r in rows if r['kind'] == 'candidate']
controls = [r for r in rows if r['kind'] == 'control']


def share(c):
    """Percent of fragments with the rarer form, and which form that is. Both ends of a segment are averaged."""
    segment = (c['left'] + c['right']) / 2
    return 100 * min(segment, c['joined']) / (segment + c['joined']), 'with segment' if segment < c['joined'] else 'without'


print('Deciding candidates that count: line, chromosome, position, length, fragments without / with the segment at each end, rarer form')
counted = [r for r in candidates if r['group'] == 'primary' and r['measurable']]
for r in counted:
    c = r['sum']
    print(f'  {r["line"]} {r["contig"]} {r["pos"] + 1:,} {r["length"]}: {c["joined"]} / {c["left"]} and {c["right"]}, {share(c)[0]:.0f}% {share(c)[1]}, both forms {r["persists"]}')
shares = [share(r['sum']) for r in counted]
print(f'  rarer form: median {median(s for s, _ in shares):.0f}%, below a third at {sum(s < 100 / 3 for s, _ in shares)} of {len(shares)}, '
      f'with the segment at {sum(form == "with segment" for _, form in shares)}')

for group in ('primary', 'same place', 'examined before'):
    mine = [r for r in rows if r['group'] == group and r['kind'] == 'candidate']
    deep = [r for r in mine if r['measurable']]
    print(f'{group}: both forms at {sum(r["persists"] for r in deep)} of {len(deep)} candidates that count and at {sum(r["persists"] for r in mine)} of {len(mine)} at any depth; '
          f'rarer form beside the kept copy {sum(r["beside"]["seen"] for r in deep):.0f}, expected {sum(r["beside"]["expected"] for r in deep):.0f}')

marks = lambda some, copy: sum(r['sum']['copies'][form][copy] for r in some for form in ('joined', 'retained'))
for group in ('primary', 'same place', 'examined before'):
    mine = [r for r in rows if r['group'] == group]
    print(f'{group}: fragments beside markers of the kept copy and of the lost copy, candidates {[marks([r for r in mine if r["kind"] == "candidate"], c) for c in "RL"]}, '
          f'controls {[marks([r for r in mine if r["kind"] == "control"], c) for c in "RL"]}')

print('Controls with both forms, or with one end of the vanished segment in at least 2 fragments')
for r in controls:
    c = r['sum']
    if r['persists'] or (c['joined'] and max(c['left'], c['right']) >= 2):
        print(f'  {r["group"]} {r["line"]} {r["contig"]} {r["pos"] + 1:,} {r["length"]}: {c["joined"]} / {c["left"]} and {c["right"]}, both forms {r["persists"]}, copies {c["copies"]}')

place = lambda r: (r['contig'], r['pos'], r['length'])
for name, some in (('candidate', [r for r in candidates if r['measurable']]), ('control', [r for r in controls if r['measurable']])):
    print(f'Distinct {name} loci that count, all groups: {len({place(r) for r in some})}, with both forms {len({place(r) for r in some if r["persists"]})}')

# Loci also counted in the earlier tests of other lines.
earlier = {}
for study in ('../other-lines/results/decide-follow-up.json.gz',):
    for r in json.loads(gzip.decompress((here / study).read_bytes()))['rows']:
        earlier.setdefault(place(r), set()).add(f'{r["line"]} {r["kind"]} {r["call"]}')
shared = [(r['group'], r['line'], r['pos'] + 1, r['kind'], r['persists'], sorted(earlier[place(r)])) for r in rows if place(r) in earlier]
print(f'Loci also in the test in other lines: {len(shared)}', [s for s in shared if s[0] == 'primary'])
