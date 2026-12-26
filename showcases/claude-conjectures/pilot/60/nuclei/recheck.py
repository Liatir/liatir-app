"""Count the meetings of segments again with separate code: whole reads placed by BWA instead of exact words, and chance measured
by shuffling the labels inside every bin of the genome 10,000 times instead of by a formula.
usage: recheck.py genome <lock.json> <genome.fa> <out.fa>        the genome, with every listed piece as a sequence of its own
       bwa mem -SP -T 25 -t 16 <out.fa> <R1> <R2> | recheck.py count <lock.json> <genome.fa> [<decide.json>]
Run with python -I. Needs numpy."""
import json, sys
from collections import Counter
from math import exp, lgamma, log

BIN, NEAR, FAR, SHUFFLES = 100_000, 1000, 1_000_000, 10_000
mode, lock = sys.argv[1], json.load(open(sys.argv[2]))
sites = lock['sites']


def genome(path):
    name, size, out = None, 0, []
    for line in open(path):
        if line[0] == '>':
            if name: out.append((name, size))
            name, size = line[1:].split()[0], 0
        else: size += len(line.strip())
    return out + [(name, size)]


if mode == 'genome':
    with open(sys.argv[4], 'w') as out:
        out.write(open(sys.argv[3]).read())
        for i, s in enumerate(sites): out.write(f'>site{i}\n{s["segment"]}\n')
    sys.exit()

import numpy as np
contigs = genome(sys.argv[3])
order = {name: i for i, (name, _) in enumerate(contigs)}
first, total = [], 0
for _, size in contigs:
    first.append(total)
    total += -(-size // BIN)
similar = {tuple(map(int, pair.split())) for pair in lock['similar']}
seen, ends, tally = set(), [], Counter()      # ends: bin and site of both ends of every contact between chromosomes


def pair(rows):
    """The pieces of one pair of reads."""
    pieces, key = [], []
    for row in rows:
        flag, contig, pos, quality = int(row[1]), row[2], int(row[3]) - 1, int(row[4])
        if not flag & 0x900: key.append((contig, pos, flag & 16))
        if flag & 0x104: continue
        site = int(contig[4:]) if contig.startswith('site') else -1
        if quality < (1 if site >= 0 else 30): continue
        c, at = (order[sites[site]['contig']], sites[site]['pos']) if site >= 0 else (order[contig], pos)
        for p in pieces:
            if p[0] == c and abs(p[1] - at) <= NEAR:
                p[2] = max(p[2], site)
                break
        else: pieces.append([c, at, site])
    if not pieces: return
    tally['placed'] += 1
    key = hash(tuple(sorted(key)))
    if key in seen:
        tally['copies'] += 1
        return
    seen.add(key)
    if len(pieces) != 2: return
    (a, x, s), (b, y, t) = pieces
    if a == b: tally['far' if abs(x - y) >= FAR else 'near'] += 1
    else:
        tally['other'] += 1
        ends.append((first[a] + x // BIN, s, first[b] + y // BIN, t))


name, rows = None, []
for line in sys.stdin:
    if line[0] == '@': continue
    row = line.split('\t', 5)
    if row[0] != name:
        if rows: pair(rows)
        name, rows = row[0], []
    rows.append(row)
pair(rows)
del seen
print(dict(tally))

ends = np.array(ends, dtype=np.int32).reshape(-1, 2)      # row 2n and row 2n + 1 are the two ends of contact n
by_bin = np.argsort(ends[:, 0], kind='stable')
start = np.searchsorted(ends[by_bin, 0], np.arange(total + 1))
random = np.random.default_rng(60)
kinds = np.array([s['kind'] for s in sites])


def meetings(one, two, rows, label):
    """Distinct pairs of sites, one of each kind, at the two ends of a contact. `label` holds the site of every end."""
    other = rows ^ 1
    met = set()
    for i, j in zip(label[rows].tolist(), label[other].tolist()):
        if i < 0 or j < 0 or i == j or (min(i, j), max(i, j)) in similar: continue
        if {kinds[i], kinds[j]} == {one, two}: met.add((min(i, j), max(i, j)))
    return len(met)



def second_homes(label):
    """Contacts of a site with one region of another chromosome that its place does not explain, and sites with many of them."""
    size = np.bincount(ends[:, 0], minlength=total)
    pairs = Counter(zip(ends[:, 0].tolist(), ends[np.arange(len(ends)) ^ 1, 0].tolist()))
    of, out = {}, Counter()
    for row in np.flatnonzero(label >= 0).tolist(): of.setdefault(int(label[row]), []).append(row)
    for site, rows in of.items():
        partner = Counter(int(ends[r ^ 1, 0]) for r in rows)
        home = int(ends[rows[0], 0])
        hot = set()
        for b, n in partner.items():
            mean = len(rows) * pairs[home, b] / size[home]
            if n > 2 and sum(exp(k * log(mean) - mean - lgamma(k + 1)) for k in range(n, n + 200)) < 1e-6: hot.add(b)
        wrong = [r for r in rows if int(ends[r ^ 1, 0]) in hot]
        if len(wrong) > 0.2 * len(rows): label[rows] = -1; out[str(kinds[site])] += 1
        else: label[wrong] = -1
    return dict(out)


label = ends[:, 1].copy()
print('sites with a second home:', second_homes(label))
labeled = np.flatnonzero(label >= 0)
names, bins = label[labeled], ends[labeled, 0]
groups = [('segment', 'segment'), ('segment', 'ordinary'), ('ordinary', 'ordinary')]
found = [meetings(one, two, labeled, label) for one, two in groups]
chance = [[] for _ in groups]
work = np.full(len(label), -1, dtype=np.int32)
for _ in range(SHUFFLES):
    # Every labelled end moves to a random end of its own bin
    rows = by_bin[start[bins] + (random.random(len(bins)) * (start[bins + 1] - start[bins])).astype(np.int64)]
    work[rows] = names
    both = rows[work[rows ^ 1] >= 0]
    for n, (one, two) in enumerate(groups): chance[n].append(meetings(one, two, both, work) if len(both) else 0)
    work[rows] = -1
mine = json.load(open(sys.argv[4]))['other'] if len(sys.argv) > 4 else None
for n, (one, two) in enumerate(groups):
    mean = sum(chance[n]) / SHUFFLES
    more = sum(c >= found[n] for c in chance[n])
    say = f'{one}-{two}: {found[n]} met, {mean:.2f} by chance, reached in {more} of {SHUFFLES} shuffles'
    if mine: say += f'; the Plugin has {mine[f"{one}-{two}"]["met"]} against {mine[f"{one}-{two}"]["expected"]:.2f}'
    print(say)
