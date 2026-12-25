#!/usr/bin/env python3
"""Recompute the verdict from the saved counts with separate code: usage recheck.py <directory with the stage records> [--follow-up]

It shares nothing with src/decide.js. The limits are written out from README.md and ../two-forms/src/rules.js, and the
stratified test is computed with exact fractions.
"""
import gzip, json, sys
from fractions import Fraction
from math import comb
from pathlib import Path

here = Path(sys.argv[1])
second = '--follow-up' in sys.argv
MIN_LINES, SHARE = (2, 1) if second else (4, 0.75)
load = lambda name: json.loads(gzip.decompress((here / f'{name}.json.gz').read_bytes()) if (here / f'{name}.json.gz').exists() else (here / f'{name}.json').read_bytes())
events = {e['id']: e for e in load('regions')['events'] if e['usable']}
loci, decided = load('sites')['loci'], load('decide-follow-up' if second else 'decide')
counts = {label: {c['name']: c for c in load(f'count-{label}')['counts']} for label in {'ancestor'} | {l for e in events.values() for l in e['used']}}


def seen(c, kept_copy):
    kept = (c['left'] + c['right']) / 2
    if c['joined'] < 3 or c['retained'] < 3 or min(c['left'], c['right']) < 2 or min(c['joined'], kept) < 0.02 * (c['joined'] + kept):
        return False
    rare = c['copies']['joined' if c['joined'] < kept else 'retained']
    return not kept_copy or (rare['R'] + rare['L'] >= 2 and rare['R'] >= 0.8 * (rare['R'] + rare['L']))


rows = []
for s in loci:
    a, candidate = counts['ancestor'][s['name']], s['kind'] == 'candidate'
    if not seen(a, False) or candidate and min(a['copies']['joined']['R'], a['copies']['retained']['R']) < 2:
        continue
    own = [counts[l][s['name']] for l in events[s['event']]['used']]
    persists = all(seen(c, candidate) for c in own)
    rarer = min(s['R']['with'], s['R']['without']) / s['R']['n']
    deep = all((c['joined'] + (c['left'] + c['right']) / 2) * rarer >= 6 for c in own)
    rows.append((s['name'], s['event'], s['line'], s['group'], s['kind'], persists, persists or not candidate or deep))


def tally(some):
    c, o = [r for r in some if r[4] == 'candidate' and r[6]], [r for r in some if r[4] == 'control']
    return sum(r[5] for r in c), len(c), sum(r[5] for r in o), len(o)


primary = [r for r in rows if r[3] == 'primary']
results = {}
for line in sorted({e['line'] for e in events.values() if e['group'] == 'primary'}):
    a, n, c, m = tally([r for r in primary if r[2] == line])
    results[line] = ('too few measurable loci' if n < 3 or m < 3 else 'controls failed' if c > 0.2 * m
                     else 'both forms persist' if a >= 0.5 * n else 'second form disappears' if a <= 0.1 * n else 'mixed')
    print(f'{line}: candidates {a}/{n}, controls {c}/{m}: {results[line]}')

chance, observed = {0: Fraction(1)}, 0
for event in sorted({r[1] for r in primary}):
    a, n, c, m = tally([r for r in primary if r[1] == event])
    k, observed, new = a + c, observed + a, {}
    for before, p in chance.items():
        for x in range(max(0, k - m), min(n, k) + 1):
            new[before + x] = new.get(before + x, 0) + p * Fraction(comb(n, x) * comb(m, k - x), comb(n + m, k))
    chance = new
p = float(sum(v for x, v in chance.items() if x >= observed))

measured = [r for r in results.values() if r != 'too few measurable loci']
share = lambda name: measured.count(name) >= SHARE * len(measured)
verdict = ('unresolved: too few measurable lines' if len(measured) < MIN_LINES else 'both forms persist in other lines' if share('both forms persist') and p < 0.01
           else 'the second form disappears in other lines, as ordinary inheritance predicts' if share('second form disappears') else 'unresolved: mixed result')
for event in sorted({r[1] for r in rows if r[3] != 'primary'}):
    a, n, c, m = tally([r for r in rows if r[1] == event])
    print(f'{event} (reported apart): candidates {a}/{n}, controls {c}/{m}')
print(f'primary: {tally(primary)}, exact p {p:.3g}, {verdict}')

same = (verdict == decided['verdict'] and abs(p - decided['stratifiedP']) <= 1e-9 * max(p, 1e-30) + 1e-15
        and results == {l['line']: l['result'] for l in decided['lines']}
        and {r[0]: r[5] for r in rows} == {r['name']: r['persists'] for r in decided['rows']})
print('same as the Plugin' if same else 'DIFFERENT FROM THE PLUGIN')
sys.exit(not same)
