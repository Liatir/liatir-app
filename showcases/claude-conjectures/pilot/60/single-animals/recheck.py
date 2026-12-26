"""Repeat the decision of the test on single animals from its saved records, with separate code.
usage: recheck.py <directory with lock-*.json and read-*.json> <animal,...> [<animal>=<reads.sam> ...]
With a SAM file of the reads at the locked sites: molecules said to carry a segment must hold its words and the others must not,
and each molecule must agree with its chromosome copy at letters found again here. Run with python -I."""
import gzip, json, os, re, sys
from collections import Counter, defaultdict
from math import comb, prod

L = dict(each=8, minor=6, control=20, other=0.2, molecules=3, share=0.02, rare=0.25, far=2000, half=0.5, need=5, animals=5, species=2, most=0.75, few=0.1, controls=0.2)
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


def call(site, rows):
    """One locus in one animal, from its list of molecules."""
    n = Counter((r['copy'], r['form']) for r in rows)
    depth = [n[c, '1'] + n[c, '0'] for c in 'AB']
    odd, all_ = n['A', 'x'] + n['B', 'x'], sum(depth)
    first = site['tally']
    known = (first['A']['with'] + first['B']['with']) / (first['A']['n'] + first['B']['n'])
    if min(depth) < L['each'] or odd > L['other'] * (all_ + odd) or (all_ * known < L['minor'] if site['kind'] == 'candidate' else all_ < L['control']):
        return None
    rare = sum(min(n[c, '1'], n[c, '0']) for c in 'AB')
    if rare < L['molecules'] or rare < L['share'] * all_: return 'one form'
    if site['kind'] == 'control': return 'both forms'
    ends = {f: [(site['pos'] - r['start'], r['end'] - site['end']) for r in rows if r['copy'] in 'AB' and r['form'] == f] for f in '10'}
    even = ends['0'] and all(max(e[i] for e in ends['1']) >= L['far'] and middle([e[i] for e in ends['1']]) >= L['half'] * middle([e[i] for e in ends['0']]) for i in (0, 1))
    return 'both forms' if even and all(n[c, '1'] <= L['rare'] * d for c, d in zip('AB', depth)) else 'unclear'


results, tables = {}, []
for name in names:
    group = name.split('-')[0]
    sites, read = record(f'lock-{group}-a')['sites'], record(f'read-{name}')['sites']
    calls = [(s['kind'], call(s, r['rows'])) for s, r in zip(sites, read)]
    n = Counter(c for c in calls if c[1])
    cand, ctrl = (sum(v for (k, _), v in n.items() if k == kind) for kind in ('candidate', 'control'))
    both, bad = n['candidate', 'both forms'], n['control', 'both forms']
    if cand < L['need'] or ctrl < L['need']: result = 'too few loci'
    elif bad > L['controls'] * ctrl: result = 'controls failed'
    elif both >= L['most'] * cand: result = 'both forms'
    elif cand - n['candidate', 'one form'] <= L['few'] * cand: result = 'one form'
    else: result = 'mixed'
    results[name] = (group, result, both, cand)
    print(f'{name}: candidates {both} of {cand}, controls {bad} of {ctrl}: {result}')
    if result != 'too few loci' and group != 'TARDI': tables.append((both, cand, bad, ctrl))

deciding = [r for r in results.values() if r[1] != 'too few loci' and r[0] != 'TARDI']
p, n = chance(tables) if tables else 1, len(deciding)
agree = lambda what: sum(r[1] == what for r in deciding) >= L['most'] * n
if n < L['animals'] or len({r[0] for r in deciding}) < L['species']: verdict = 'unresolved: too few animals'
elif any(r[0] == 'TARDI' and r[3] >= L['need'] and r[2] > L['controls'] * r[3] for r in results.values()): verdict = 'unresolved: the comparison animals show both forms too'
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
