#!/usr/bin/env python3
"""Recompute both answers from the saved counts with separate code: usage recheck.py <directory with the stage records>

It shares nothing with src/decide.js. The limits are written out from README.md. Run with python -I.
"""
import gzip, json, sys
from pathlib import Path

here = Path(sys.argv[1])
load = lambda name: json.loads(gzip.decompress(p.read_bytes()) if (p := here / f'{name}.json.gz').exists() else (here / f'{name}.json').read_bytes())
decided, locked, regions = load('decide'), load('lock')['sites'], load('regions')['stretches']
LINES, SHARE_LINES = (1, 1) if decided.get('synthetic') else (3, 15)
middle = lambda v: sorted(v)[len(v) // 2]
ratio = lambda a, b: a / b if b else 0


def share(c):
    kept = (c['left'] + c['right']) / 2
    return ratio(kept, kept + c['joined']), kept + c['joined'], kept


# Places confirmed in the founding culture
founding = load('count-ancestor')['counts']
rows = []
for i, (site, c) in enumerate(zip(locked, founding)):
    part, total, kept = share(c)
    seen = c['joined'] >= 3 and c['retained'] >= 3 and min(c['left'], c['right']) >= 2 and min(part, 1 - part) >= 0.02
    if seen and (site['kind'] == 'control' or part <= 0.25):
        rows.append((site, c))
print(f"{sum(s['kind'] == 'candidate' for s, _ in rows)} candidates and {sum(s['kind'] == 'control' for s, _ in rows)} controls confirmed")

read_before = {(r['line'], r['contig'], r['pos']) for r in decided['sites'] if r['read']}
libraries = {}
for name in sorted(here.glob('count-*.json*')):
    label = name.name.split('.')[0][len('count-'):]
    if label != 'ancestor':
        libraries.setdefault(label.split('-')[0], {})[label] = load(f'count-{label}')['counts']

copies, shares, same = {}, {}, True
plugin = {(r['line'], r['contig'], r['pos'], r['kind']): r for r in decided['sites']}
for line, own in libraries.items():
    stretches = {r['contig']: r for r in regions if r['line'] == line}
    lost_total = kept_total = predicted = 0.0
    calls, changes = [], []
    for i, (site, before) in enumerate(rows):
        gone, stretch = None, stretches.get(site['contig'])
        if stretch and all(stretch['lost'][w] if 0 <= (w := x // 50000) < len(stretch['lost']) else False for x in (site['pos'] - 5000, site['end'] + 5000)):
            letters = {m['pos']: chr(m['kept']) for m in stretch['markers']}
            a, b = (sum(letters.get(m[0]) == m[k] for m in site['letters']) for k in (1, 2))
            if a + b >= 2 and max(a, b) >= 0.9 * (a + b):
                gone = 'L' if a > b else 'R'
        use = stretch['used'] if gone else list(own)
        now = {k: sum(own[l][i][k] for l in use) for k in ('joined', 'left', 'right')}
        carry = {k: sum(own[l][i]['copies']['retained'][k] for l in use) for k in 'RL'}
        if plugin[line, site['contig'], site['pos'], site['kind']]['lost'] != gone:
            same = False
        if site['kind'] != 'candidate':
            continue
        if (line, site['contig'], site['pos']) in read_before:
            continue
        if gone:
            was = before['copies']['retained']
            lost_total += carry[gone]
            kept_total += carry['L' if gone == 'R' else 'R']
            predicted += (carry['R'] + carry['L']) * ratio(was[gone], was['R'] + was['L'])
        (then, _, _), (after, total, _) = share(before), share(now)
        if total * then < 6:
            continue
        change = after / then
        calls.append('settled' if change <= 0.1 or after >= 0.4 else 'same share' if 0.4 <= change <= 2.5 else 'between')
        changes.append(change)
    copies[line] = (lost_total, kept_total, predicted)
    n = len(calls)
    shares[line] = 'too few sites' if n < 20 else next((r for r in ('same share', 'settled') if calls.count(r) >= 0.75 * n), 'mixed')
    print(f'{line}: lost copy {lost_total:.0f} fragments, {predicted:.1f} predicted by two genomes; share {calls.count("same share")} same, {calls.count("settled")} settled of {n}'
          + (f', middle change {middle(changes):.2f}' if n else '') + f': {shares[line]}')

counted = [c for c in copies.values() if c[2] >= 5]
whole = ratio(sum(c[0] for c in counted), sum(c[2] for c in counted))
first = ('unresolved: too few lines' if len(counted) < LINES else
         'one genome: fragments with the segments have lost the same copy' if whole <= 0.1 and sum(ratio(c[0], c[2]) <= 0.1 for c in counted) >= 0.75 * len(counted) else
         'two genomes: fragments with the segments keep the copy that the line lost' if whole >= 0.5 else 'unresolved: mixed result')
told = [r for r in shares.values() if r != 'too few sites']
second = ('unresolved: too few lines' if len(told) < SHARE_LINES else
          'the lines keep the share of the founding culture' if told.count('same share') >= 0.75 * len(told) else
          'the lines settled on one form, as ordinary inheritance predicts' if told.count('settled') >= 0.75 * len(told) else 'unresolved: mixed result')
print(f'{len(counted)} lines, ratio {whole:.3f}: {first}\n{len(told)} lines: {second}')

one, two = decided['oneGenome']['new'], decided['sameShare']['new']
same = (same and first == one['verdict'] and second == two['verdict'] and abs(whole - one['ratio']) < 1e-9
        and all((r['lost'], r['kept']) == copies[r['line']][:2] and abs(r['predicted'] - copies[r['line']][2]) < 1e-6 for r in one['lines'])
        and shares == {r['line']: r['result'] for r in two['lines']})
print('same as the Plugin' if same else 'DIFFERENT FROM THE PLUGIN')
sys.exit(not same)
