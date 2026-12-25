#!/usr/bin/env python3
"""Side figures of the README, from results/ and the first test's results only. usage: python figures.py"""
import gzip, json
from pathlib import Path
from statistics import median

here = Path(__file__).parent
load = lambda name: json.loads(gzip.decompress((here / 'results' / f'{name}.json.gz').read_bytes()))
rows, sites = load('decide-follow-up')['rows'], {s['name']: s for s in load('sites')['loci']}
clone = {c['name']: c for c in load('count-ancestor')['counts']}


def share(c):
    kept = (c['left'] + c['right']) / 2
    return 100 * kept / (kept + c['joined'])


def spread(values):
    return f'{median(values):.1f}% ({min(values):.1f} to {max(values):.1f}%)'


print('Share of molecules with the segment, median and range over candidates')
for event in sorted({r['event'] for r in rows if r['kind'] == 'candidate'}):
    mine = [r for r in rows if r['event'] == event and r['kind'] == 'candidate']
    long = [100 * sites[r['name']]['R']['with'] / (sites[r['name']]['R']['with'] + sites[r['name']]['R']['without']) for r in mine]
    print(f'  {event} ({len(mine)}): long reads, kept copy {spread(long)}; founding clone {spread([share(clone[r["name"]]) for r in mine])}; '
          + '; '.join(f'{label} {spread([share(r["counts"][label]) for r in mine])}' for label in mine[0]['counts']))

print('Fragments of the form each control had only on the lost copy, and of the other form')
total = [0, 0]
for event in sorted({r['event'] for r in rows}):
    mine = [r for r in rows if r['event'] == event and r['kind'] == 'control' and not r['persists']]
    for label in (mine[0]['counts'] if mine else []):
        lost = kept = 0
        for r in mine:
            c = r['counts'][label]
            segment_kept = sites[r['name']]['R']['with'] > sites[r['name']]['R']['without']
            lost += c['joined'] if segment_kept else min(c['left'], c['right'])
            kept += c['retained'] if segment_kept else c['joined']
        total = [total[0] + lost, total[1] + kept]
        print(f'  {event} {label}, {len(mine)} controls: {lost} and {kept}')
print(f'  all: {total[0]} and {total[1]}')

print('Candidate fragments beside markers of the kept copy and of the lost copy')
for event in sorted({r['event'] for r in rows if r['kind'] == 'candidate'}):
    mine = [r for r in rows if r['event'] == event and r['kind'] == 'candidate']
    for label in mine[0]['counts']:
        side = lambda form, copy: sum(r['counts'][label]['copies'][form][copy] for r in mine)
        print(f'  {event} {label}: with segment {side("retained", "R")} and {side("retained", "L")}, without {side("joined", "R")} and {side("joined", "L")}')

place = lambda r: (r['contig'], r['pos'], r['length'])
for kind in ('candidate', 'control'):
    mine = [r for r in rows if r['kind'] == kind]
    print(f'Distinct {kind} loci in all groups: {len({place(r) for r in mine})}, persisting {len({place(r) for r in mine if r["persists"]})}, '
          f'too shallow to call {len({place(r) for r in mine if r["call"] == "unresolved"})}')
print('Persisting controls:', [(r['event'], r['pos'], r['length']) for r in rows if r['kind'] == 'control' and r['persists']])

first = {(r['pos'], r['kind'], r['length']): r for r in json.loads((here / '../two-forms/results/decide.json').read_text(encoding='utf-8'))['rows']}
again = {(r['pos'], r['kind'], r['length']): r for r in rows if r['group'] == 'repeat'}
pairs = [(first[k]['counts'][l], again[k]['counts'][l]) for k in first.keys() & again.keys() for l in ('D5C3-45', 'D5C3-81')]
same = sum(all(a[x] == b[x] for x in ('joined', 'left', 'right', 'retained')) for a, b in pairs)
print(f'Repeat stretch: {len(first.keys() & again.keys())} of {len(first)} loci shared with the first test, {same} of {len(pairs)} counts identical')
