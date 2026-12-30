"""Look up the rare segments of one species in another again with separate code: places found by BWA instead of minimap2, and segments
compared by the short words they share instead of by alignment. The ends are recognized by their words of 5 letters, wherever they lie,
instead of letter by letter.
usage: recheck.py beside <directory of sites> <one> <genome of one> <out.fa>      the letters beside each place, joined without the segment
       bwa mem -a <own pieces of two> <out.fa> | recheck.py compare <directory of sites> <one> <two> <genome of two> [<decide.json>]
       recheck.py ends <directory of sites> <species to learn from> <species ...>
Run with python -I."""
import glob, json, re, sys
from collections import Counter
from math import comb, log
from statistics import median

BESIDE, NEEDED, CLOSE, K, SAME = 1500, 500, 100, 11, 0.12      # two unrelated segments share almost no words of 11 letters
PAIR = str.maketrans('ACGT', 'TGCA')
turn = lambda s: s.translate(PAIR)[::-1]
words = lambda s: {s[i:i + K] for i in range(len(s) - K + 1)}


def sites(folder, group):
    parts = [json.load(open(f)) for f in glob.glob(f'{folder}/sites-{group}-a-*.json')]
    assert len(parts) == int(parts[0]['part'].split('/')[1])
    return [s for p in sorted(parts, key=lambda p: int(p['part'].split('/')[0])) for s in p['sites']]


def genome(path):
    out, name = {}, None
    for line in open(path):
        if line[0] == '>': name = line[1:].split()[0]; out[name] = []
        else: out[name].append(line.strip())
    return {n: ''.join(p) for n, p in out.items()}


def kept(a, b):
    """Share of the words of the shorter text that the longer one has, and the changed letters that this implies."""
    a, b = sorted((words(a), words(b)), key=len)
    share = len(a & b) / len(a) if a else 0
    return share, 1 - share ** (1 / K) if share else 1


mode, folder, one = sys.argv[1:4]
if mode == 'ends':
    def bags(group):
        out = {'candidate': [], 'control': []}
        for s in sites(folder, group):
            if not s['reasons'] and len(s['segment']) >= 40: out[s['kind']].append([end[i:i + 5] for end in (s['segment'][:25], turn(s['segment'][-25:])) for i in range(21)])
        return out
    known = bags(one)
    count = {kind: Counter(w for bag in known[kind] for w in bag) for kind in known}
    total = {kind: sum(count[kind].values()) + 1024 for kind in known}
    weight = lambda w: log((count['candidate'][w] + 1) / total['candidate']) - log((count['control'][w] + 1) / total['control'])
    for group in sys.argv[4:]:
        scores = {kind: [sum(map(weight, bag)) for bag in list_] for kind, list_ in bags(group).items()}
        wins = sum((a > b) + (a == b) / 2 for a in scores['candidate'] for b in scores['control']) / len(scores['candidate']) / len(scores['control'])
        print(json.dumps(dict(species=group, learnedIn=one, segments=len(scores['candidate']), ordinary=len(scores['control']), wins=round(wins, 3))))
    sys.exit()

mine = [s for s in sites(folder, one) if not s['reasons']]
if mode == 'beside':
    text = genome(sys.argv[4])
    with open(sys.argv[5], 'w') as out:
        for i, s in enumerate(mine):
            c = text[s['contig']]
            left, right = c[max(0, s['pos'] - BESIDE):s['pos']], c[s['end']:s['end'] + BESIDE]
            out.write(f'>{i}:{len(left)}\n{left}{right}\n')
    sys.exit()

two, text = sys.argv[4], genome(sys.argv[5])
there = {}
for s in sites(folder, two): there.setdefault(s['contig'], []).append(s)
places, besides = {}, {}
for line in sys.stdin:
    if line[0] == '@': continue
    name, flag, contig, pos, _, cigar, _, _, _, seq = line.split('\t')[:10]
    if int(flag) & 4: continue
    index, junction = map(int, name.split(':'))
    steps = [(int(n), op) for n, op in re.findall(r'(\d+)([MIDSH])', cigar)]
    size = sum(n for n, op in steps if op in 'MISH')
    goal = size - junction if int(flag) & 16 else junction
    q, t, spot, first, last = 0, int(pos) - 1, None, None, None
    for n, op in steps:
        if op in 'SH': q += n; continue
        if first is None: first = q
        if op == 'M':
            if spot is None and q + n >= goal: spot = t + goal - q
            q += n; t += n
        elif op == 'I': q += n
        else:
            if spot is None and q >= goal: spot = t
            t += n
        last = q
    if spot is not None and goal - first >= NEEDED and last - goal >= NEEDED:
        places.setdefault(index, []).append((contig, spot, '-' if int(flag) & 16 else '+'))
        if len(seq) > 1 and not int(flag) & 0x900: besides[index] = kept(seq, text[contig][max(0, spot - BESIDE):spot + BESIDE])[1]

rare = lambda s: s['kind'] == 'candidate' and all(4 * c['with'] <= c['n'] for c in (s['tally']['A'], s['tally']['B']))
shown, changed, beside = {'candidate': Counter(), 'control': Counter()}, [], []
for i, s in enumerate(mine):
    if i not in places: continue
    best = 'nothing'
    for contig, spot, strand in places[i]:
        for o in there.get(contig, []):
            if not o['pos'] - CLOSE <= spot <= o['end'] + CLOSE: continue
            a, b = s['segment'], o['segment'] if strand == '+' else turn(o['segment'])
            share, change = kept(a, b)
            if share < SAME or min(len(a), len(b)) < 0.8 * max(len(a), len(b)): continue
            if rare(o):
                if best != 'rare again' and s['kind'] == 'candidate': changed.append(change); beside.append(besides.get(i, change))
                best = 'rare again'
            elif best == 'nothing': best = 'other'
    shown[s['kind']][best] += 1
n, m = sum(shown['candidate'].values()), sum(shown['control'].values())
a, c = shown['candidate']['rare again'], shown['control']['rare again']
p = sum(comb(n, k) * comb(m, a + c - k) for k in range(a, min(n, a + c) + 1)) / comb(n + m, a + c)
result = dict(one=one, two=two, segments=n, again=a, ordinary=m, ordinaryAgain=c, p=p, changed=median(changed) if changed else None, beside=median(beside) if beside else None)
print(json.dumps(result))
if len(sys.argv) > 6:
    theirs = next(d for d in json.load(open(sys.argv[6]))['directions'] if d['one'] == one)
    print('Plugin:', json.dumps({k: theirs[k] for k in ('segments', 'again', 'ordinary', 'ordinaryAgain', 'p', 'change')}))
