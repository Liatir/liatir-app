"""Repeat the decision from the saved records with separate code, and check forms against the letters of the reads.
usage: recheck.py <directory with sites.json and molecules-*.json> [<reads.sam> ...]
With SAM files: molecules said to carry a segment must hold its words, and the others must not. Run with python -I."""
import gzip, json, os, sys
from math import comb, prod

L = dict(expected=6, control=20, other=0.3, molecules=3, share=0.02, gap=1000, pair=3)
where, sams = sys.argv[1], sys.argv[2:]


def record(name):
    path = os.path.join(where, name + '.json')
    return json.load(open(path)) if os.path.exists(path) else json.load(gzip.open(path + '.gz'))


def chance(tables):
    """One-sided exact test over tables (a of n, c of m): the chance of at least this many a, with each a + c fixed."""
    ways = {0: 1}
    for a, n, c, m in tables:
        new = {}
        for x in range(max(0, a + c - m), min(n, a + c) + 1):
            for total, w in ways.items():
                new[total + x] = new.get(total + x, 0) + w * comb(n, x) * comb(m, a + c - x)
        ways = new
    return sum(w for t, w in ways.items() if t >= sum(a for a, *_ in tables)) / prod(comb(n + m, a + c) for a, n, c, m in tables)


sites, places = record('sites')['sites'], {}
for library in ('nanopore-1', 'nanopore-2'):
    for p in record('molecules-' + library)['places']:
        places.setdefault(p['event'], []).extend(p['rows'])

loci, pairs = [], []
for event, rows in places.items():
    mine = [s for s in sites if s['event'] == event]
    rare = [min(s['R']['with'], s['R']['without']) / s['R']['n'] for s in mine]
    for i, s in enumerate(mine):
        if not s.get('represents'):
            continue
        seen = ''.join(r['forms'][i] for r in rows)
        one, zero, odd = seen.count('1'), seen.count('0'), seen.count('x')
        deep = (one + zero) * rare[i] >= L['expected'] if s['kind'] == 'candidate' else one + zero >= L['control']
        if deep and odd <= L['other'] * (one + zero + odd):
            loci.append((event, s['kind'], s['pos'], one, zero, min(one, zero) >= max(L['molecules'], L['share'] * (one + zero))))
    c = [i for i, s in enumerate(mine) if s['kind'] == 'candidate']
    for i, j in zip(c, c[1:]):
        gap = mine[j]['pos'] - mine[i]['end']
        n = {k: sum(r['forms'][i] + r['forms'][j] == k for r in rows) for k in ('11', '10', '01', '00')}
        if gap >= L['gap'] and sum(n.values()) * min(rare[i], rare[j]) >= L['pair']:
            pairs.append((event, mine[i]['pos'], mine[j]['pos'], gap, n))

tables = [[sum(1 for e, k, _, _, _, b in loci if e == event and k == kind and b >= least) for kind in ('candidate', 'control') for least in (True, False)] for event in places]
tables = [(a, n, c, m) for a, n, c, m in tables]
a, n, c, m = (sum(t[i] for t in tables) for i in range(4))
p = chance(tables)
if n < 6 or m < 6: verdict = 'unresolved: too few loci'
elif c > 0.2 * m: verdict = 'unresolved: controls failed'
elif a >= 0.75 * n and p < 0.01: verdict = 'both forms sit on whole molecules of the kept copy'
elif a <= 0.1 * n: verdict = 'the second form disappears, as ordinary inheritance predicts'
else: verdict = 'unresolved: mixed result'
print(f'candidates {a} of {n}, controls {c} of {m}, p = {p:.2g}: {verdict}')
together = 0
for event, first, second, gap, n in pairs:
    one, none = n['11'] + n['10'], n['01'] + n['00']
    d = n['11'] / max(1, one) - n['01'] / max(1, none)
    together += (enough := min(one, none, n['11'] + n['01'], n['10'] + n['00']) >= 3) and d >= 0.5
    print(f'{event} {first} {second} gap {gap}: {n} difference {d:.2f}' + ('' if enough else ' one form left'))
print(f'pairs together {together} of {len(pairs)}, p = {chance([(n["11"], n["11"] + n["10"], n["01"], n["01"] + n["00"]) for *_, n in pairs]):.2g}')

if sams:
    K = 12
    words = lambda t: {t[i:i + K] for i in range(len(t) - K + 1)}
    calls, mine = {}, {}
    for event, rows in places.items():
        mine[event] = [(i, s, words(s['segment'])) for i, s in enumerate(s for s in sites if s['event'] == event) if s['kind'] == 'candidate']
        for r in rows:
            calls[event, r['name']] = r
    shares, done = {'1': [], '0': []}, set()
    for path in sams:
        for line in open(path):
            f = line.split('\t', 10)
            for event in places if line[0] != '@' else ():
                r = calls.get((event, f[0]))
                if not r or (event, f[0]) in done:
                    continue
                done.add((event, f[0]))
                have = words(f[9])          # SAM writes every read on the strand of the reference, as the segments are
                for i, s, w in mine[event]:
                    if r['forms'][i] in '01':
                        shares[r['forms'][i]].append(len(w & have) / len(w))
    for form, values in shares.items():
        values.sort()
        if values:
            at = lambda q: values[min(len(values) - 1, int(q * len(values)))]
            print(f'form {form}: {len(values)} readings, share of the segment\'s words in the read: 5% {at(.05):.2f}, median {at(.5):.2f}, 95% {at(.95):.2f}')
