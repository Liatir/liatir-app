"""Repeat the decision of the test on single animals from its saved records, with separate code.
usage: recheck.py <directory with look-*.json, lock-*.json and read-*.json> <animal,...> [<animal>=<reads.sam> ...]
With a SAM file of the reads at the locked sites: molecules said to carry a segment must hold its words and the others must not,
and each molecule must agree with its chromosome copy at letters found again here. Run with python -I."""
import gzip, json, os, re, sys
from collections import Counter, defaultdict
from math import comb, exp, prod

L = dict(each=8, other=0.2, third=0.5, loci=10, expected=30, both=0.25, one=0.1, spread=0.5, controls=0.2, alike=0.2, animals=5, species=2, most=0.75)
where, names, sams = sys.argv[1], sys.argv[2].split(','), dict(a.split('=', 1) for a in sys.argv[3:])
art = names[0].startswith('ART')
if art: L.update(animals=1, species=1)


def record(name):
    path = os.path.join(where, name + '.json')
    return json.load(open(path)) if os.path.exists(path) else json.load(gzip.open(path + '.gz'))


def middle(v):
    return sorted(v)[len(v) // 2]


def chance(tables):
    """One-sided exact test over tables (a of n, c of m): the chance of at least this many a, with each a + c fixed."""
    ways = {0: 1}
    for a, n, c, m in tables:
        new = defaultdict(int)
        for x in range(max(0, a + c - m), min(n, a + c) + 1):
            for t, w in ways.items():
                new[t + x] += w * comb(n, x) * comb(m, a + c - x)
        ways = new
    return sum(w for t, w in ways.items() if t >= sum(t[0] for t in tables)) / prod(comb(n + m, a + c) for a, n, c, m in tables)


def count(site, rows, linked):
    """One locus in one animal, from its list of molecules: those with a segment on a copy that mostly lacks it, and the number expected."""
    n = Counter((r['copy'], r['form']) for r in rows)
    depth = {c: n[c, '1'] + n[c, '0'] for c in 'AB'}
    odd, total = n['A', 'x'] + n['B', 'x'], sum(depth.values())
    if min(depth.values()) < L['each'] or odd > L['other'] * (total + odd): return None
    first = [site['tally'][c] for c in 'AB']
    own = any((x or 0) > 1 for x in linked.values())      # letters of their own: a third version of the place
    return 0 if own else sum(n[c, '1'] for c in 'AB' if 2 * n[c, '1'] < depth[c]), total * sum(t['with'] for t in first) / sum(t['n'] for t in first)


OUT = ('too few loci', 'more than one animal')
results, tables = {}, []
for name in names:
    group = name.split('-')[0]
    locked, read = record(f'lock-{group}-a'), record(f'read-{name}')['sites']
    sites = locked['sites']
    density = sum(s['kind'] == 'candidate' for s in sites) / locked['searched']
    seen = [(s['kind'], count(s, r['rows'], r['linked'])) for s, r in zip(sites, read)]
    cand, ctrl = ([c for kind, c in seen if kind == k and c] for k in ('candidate', 'control'))
    found, expected = sum(c[0] for c in cand), sum(c[1] for c in cand)
    show, bad = sum(c[0] > 0 for c in cand), sum(c[0] > 0 for c in ctrl)
    amount = found / expected if expected else 0
    spread = show / sum(1 - exp(-amount * c[1]) for c in cand) if found else 0
    if record(f'look-{name}')['third'] > L['third']: result = 'more than one animal'
    elif min(len(cand), len(ctrl)) < L['loci'] or expected < L['expected']: result = 'too few loci'
    elif bad > L['controls'] * len(ctrl): result = 'controls failed'
    elif amount >= L['both'] and spread >= L['spread']: result = 'both forms'
    elif amount <= L['one']: result = 'one form'
    else: result = 'mixed'
    results[name] = (group, result, amount, density)
    print(f'{name}: molecules with a segment {found} of {expected:.0f}, candidates {show} of {len(cand)}, spread {spread:.2f}, controls {bad} of {len(ctrl)}: {result}')
    if result not in OUT and group != 'TARDI': tables.append((show, len(cand), bad, len(ctrl)))

deciding = [r for r in results.values() if r[1] not in OUT and r[0] != 'TARDI']
p, n = chance(tables) if tables else 1, len(deciding)
agree = lambda what: sum(r[1] == what for r in deciding) >= L['most'] * n
if n < L['animals'] or len({r[0] for r in deciding}) < L['species']: verdict = 'unresolved: too few animals'
elif any(r[0] == 'TARDI' and (r[1] not in OUT and r[2] > L['one'] or r[3] > L['alike'] * min(d[3] for d in deciding)) for r in results.values()): verdict = 'unresolved: the comparison animals show both forms too'
elif agree('both forms') and p < 0.01: verdict = 'one animal holds both forms on one chromosome copy'
elif agree('one form'): verdict = 'one animal holds one form on each chromosome copy'
else: verdict = 'unresolved: mixed result'
print(f'{n} animals, p = {p:.2g}: {verdict}')

K = 15
words = lambda t: {t[i:i + K] for i in range(len(t) - K + 1)}
for name, path in sams.items():
    sites, read = record(f"lock-{name.split('-')[0]}-a")['sites'], record(f'read-{name}')['sites']
    wanted = defaultdict(list)
    for i, r in enumerate(read):
        for row in r['rows']: wanted[r['contig'], row['name']].append((i, row))
    letters, shares, done = [defaultdict(dict) for _ in sites], {'1': [], '0': []}, set()
    known = [words(s['segment']) for s in sites]
    for line in open(path):
        f = line.split('\t', 10)
        if line[0] == '@' or (f[2], f[0]) not in wanted: continue
        have = None
        for i, row in wanted[f[2], f[0]]:
            if sites[i]['kind'] == 'candidate' and row['form'] in '10' and (i, f[0]) not in done:
                done.add((i, f[0])); have = have or words(f[9])
                shares[row['form']].append(len(known[i] & have) / len(known[i]))
            r, q = int(f[3]) - 1, 0
            for size, op in re.findall(r'(\d+)([MIDNS=X])', f[5]):
                size = int(size)
                if op in 'M=X':
                    for p in range(max(r, sites[i]['pos'] - 3000), min(r + size, sites[i]['end'] + 3000)):
                        letters[i][p][f[0]] = f[9][q + p - r]
                    r += size; q += size
                elif op in 'IS': q += size
                else: r += size
    good = bad = 0
    for i, r in enumerate(read):
        if sites[i]['kind'] != 'candidate': continue
        common = {c: [x['name'] for x in r['rows'] if x['copy'] == c and x['form'] == '0'] for c in 'AB'}
        rare = {c: [x['name'] for x in r['rows'] if x['copy'] == c and x['form'] == '1'] for c in 'AB'}
        for p, seen in letters[i].items():
            top = {}
            for c in 'AB':
                n = Counter(seen[m] for m in common[c] if m in seen)
                if n and n.most_common(1)[0][1] >= 0.95 * sum(n.values()) and sum(n.values()) >= 10: top[c] = n.most_common(1)[0][0]
            if len(top) < 2 or top['A'] == top['B']: continue
            for c in 'AB':
                for m in rare[c]:
                    if m in seen: good += seen[m] == top[c]; bad += seen[m] == top['B' if c == 'A' else 'A']
    print(f'{name}: segment words held by molecules with it, median {middle(shares["1"]) if shares["1"] else 0:.2f}, without it {middle(shares["0"]) if shares["0"] else 0:.2f}; '
          f'letters of molecules with a segment that fit their copy {good}, the other copy {bad}')
