#!/usr/bin/env python3
"""Recompute the verdict from the saved counts with separate code: usage recheck.py <directory with the stage records> [second]

It shares nothing with src/decide.js. The limits are written out from README.md, and the stratified test is computed with
exact fractions.
"""
import gzip, json, sys
from fractions import Fraction
from math import comb
from pathlib import Path

here = Path(sys.argv[1])
second = 'second' in sys.argv[2:]
min_lines, min_candidates, agree = (2, 6, 1) if second else (4, 10, 0.75)
load = lambda name: json.loads(gzip.decompress((here / f'{name}.json.gz').read_bytes()) if (here / f'{name}.json.gz').exists() else (here / f'{name}.json').read_bytes())
events = {e['id']: e for e in load('regions')['events'] if e['usable']}
loci, decided = load('sites')['loci'], load('decide-follow-up' if second else 'decide')
counts = {label: {c['name']: c for c in load(f'count-{label}')['counts']} for label in {'ancestor'} | {l for e in events.values() for l in e['used']}}


def seen(joined, left, right, retained, beside, kept_copy, fragments, ends, marked):
    segment = (left + right) / 2
    if joined < fragments or retained < fragments or min(left, right) < ends or min(joined, segment) < 0.02 * (joined + segment):
        return False
    on, off = beside['joined' if joined < segment else 'retained']
    return not kept_copy or (on + off >= marked and on >= 0.8 * (on + off))


def read(cs):
    beside = {form: tuple(sum(c['copies'][form][copy] for c in cs) for copy in 'RL') for form in ('joined', 'retained')}
    return [sum(c[key] for c in cs) for key in ('joined', 'left', 'right', 'retained')] + [beside]


rows = []
for s in loci:
    candidate, clone = s['kind'] == 'candidate', read([counts['ancestor'][s['name']]])
    if not seen(*clone, False, 3, 2, 2) or candidate and min(clone[4]['joined'][0], clone[4]['retained'][0]) < 2:
        continue
    line = read([counts[l][s['name']] for l in events[s['event']]['used']])
    depth = line[0] + (line[1] + line[2]) / 2
    deep = depth * min(s['R']['with'], s['R']['without']) >= 3 * s['R']['n'] if candidate else depth >= 20
    rows.append((s['name'], s['event'], s['line'], s['group'], candidate, deep, seen(*line, candidate, 2, 1, 1)))


def tally(some):
    c, o = [r[6] for r in some if r[4] and r[5]], [r[6] for r in some if not r[4] and r[5]]
    return sum(c), len(c), sum(o), len(o)


def chance(some):
    total, observed = {0: Fraction(1)}, 0
    for event in sorted({r[1] for r in some}):
        a, n, c, m = tally([r for r in some if r[1] == event])
        k, observed, new = a + c, observed + a, {}
        for before, p in total.items():
            for x in range(max(0, k - m), min(n, k) + 1):
                new[before + x] = new.get(before + x, 0) + p * Fraction(comb(n, x) * comb(m, k - x), comb(n + m, k))
        total = new
    return float(sum(v for x, v in total.items() if x >= observed))


primary = [r for r in rows if r[3] == 'primary']
results, sizes = {}, {}
for line in sorted({e['line'] for e in events.values() if e['group'] == 'primary'}):
    a, n, c, m = tally([r for r in primary if r[2] == line])
    results[line] = ('too few measurable loci' if n < 1 or m < 2 else 'controls failed' if c > 0.2 * m
                     else 'both forms persist' if a >= 0.5 * n else 'second form disappears' if a <= 0.1 * n else 'mixed')
    if results[line] != 'too few measurable loci':
        sizes[line] = n
    print(f'{line}: candidates {a}/{n}, controls {c}/{m}: {results[line]}')
p = chance(primary)
without = {line: chance([r for r in primary if r[2] != line]) for line in sizes if sizes[line] == max(sizes.values())}
share = lambda name: sum(results[l] == name for l in sizes) >= agree * len(sizes)
verdict = ('unresolved: too few measurable lines' if len(sizes) < min_lines else 'unresolved: too few measurable candidates' if sum(sizes.values()) < min_candidates
           else 'both forms persist on a single chromosome copy' if share('both forms persist') and p < 0.01 and without[decided['largest']] < 0.01
           else 'the second form disappears, as ordinary inheritance predicts' if share('second form disappears') else 'unresolved: mixed result')
for event in sorted({r[1] for r in rows if r[3] != 'primary'}):
    a, n, c, m = tally([r for r in rows if r[1] == event])
    print(f'{event} (reported apart): candidates {a}/{n}, controls {c}/{m}')
print(f'primary: {tally(primary)}, exact p {p:.3g}, without {decided["largest"]} {without.get(decided["largest"], 1):.3g}, {verdict}')

close = lambda a, b: abs(a - b) <= 1e-9 * max(a, 1e-30) + 1e-15
same = (close(p, decided['stratifiedP']) and close(without.get(decided['largest'], 1), decided['pWithoutLargest'])
        and (verdict == decided['verdict'] or decided.get('synthetic'))   # artificial data has one line, so only the counts are compared
        and results == {l['line']: l['result'] for l in decided['lines']}
        and {r[0]: r[5:] for r in rows} == {r['name']: (r['measurable'], r['persists']) for r in decided['rows']})
print('same as the Plugin' if same else 'DIFFERENT FROM THE PLUGIN')
sys.exit(not same)
