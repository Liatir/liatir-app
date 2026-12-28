"""Independent word placements, copy counts, median reach, spacing and original denominator."""
from collections import Counter,defaultdict
import json
from pathlib import Path
import pysam
import re
import hashlib

frozen=Path.cwd().name=='exact-audit'
origin=Path('../exact') if frozen else Path('.')
load=lambda f:json.loads((origin/(f+'.json')).read_text())
multiple=0
absent=0
power=Path.cwd().name.startswith('power-')
sim=Path.cwd().name=='traps' or power
sites,anchors,votes=map(load,['targets','anchors','votes'])
seqs=defaultdict(set)
needed={r['name'] for s in sites for r in s['rows']}
with pysam.AlignmentFile(str(origin/'reads.sam'),'r') as records:
    for m in records.fetch(until_eof=True):
        if m.query_name not in needed:continue
        if not m.query_sequence:
            absent+=1
            continue
        seqs[m.reference_name,m.query_name].add(m.query_sequence)
# SAM may store a read on either strand. Never identify distinct strings as one molecule.
for key,values in seqs.items():
    if len(values)>1:
        multiple+=1
        assert len(values)==2
        a,b=values
        assert a==b.translate(str.maketrans('ACGT','TGCA'))[::-1],key
with pysam.FastxFile('test.fa' if sim else '../dna/work/single-animals/VAGA.fa') as f:
    genome={r.name:r.sequence for r in f}

rc=lambda s:s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def med(xs):return sorted(xs)[len(xs)//2]
def valid(t):
    return int(t['n']>=20 and t['with']>=4 and 100*t['with']>=3*t['n'])
def bridged(word,seq):
    return [m.start() for m in re.finditer('(?='+word+')',seq)]

def recount(s,a,v):
    c=s['contig']
    ref=genome[c]
    x,y=s['pos'],s['end']
    pre=max(0,x-11000)
    inside=ref[x:y] if x<y else s['segment']
    left=ref[pre:x]
    right=ref[y:y+35]
    full=left+inside+right
    short=left+right
    i=len(left)
    while i and full[i-1]==full[i-1+len(inside)]: i-=1
    assert (i+pre,i+pre+y-x)==(a['a'],a['b'])
    l,r=short[max(0,i-35):i],short[i:i+35]
    assert (l,full[i:i+len(inside)],r)==(a['left'],a['piece'],a['right'])
    unique=all(len(w)==35 and sum(g.count(w)+g.count(rc(w)) for g in genome.values())==1 for w in [l,r])
    ok=unique and 100<=len(inside)<=10000 and not re.search('[^ACGT]',inside+l+r)
    assert bool(ok)==v['specific']
    keep=set()
    for row in s['rows']:
        if row['form'] not in ('1','0') or row['copy'] not in ('A','B'): continue
        name=row['name']
        values=seqs[c,name]
        assert values, name
        hits=Counter()
        for seq in values:
            for start in bridged(l,seq):
                after=start+len(l)
                if seq.startswith(r,after): hits['0']+=1
                if seq.startswith(a['piece']+r,after): hits['1']+=1
        if hits=={row['form']:1}: keep.add(name)
    if keep!=set(v['exact']) or len(keep)!=len(v['exact']): raise ValueError('raw vote disagreement')
    assert all(r['name'] in keep for r in v['rows'])
    yes=False
    for copy in ('A','B'):
        rows=[r for r in v['rows'] if r['copy']==copy]
        counts=Counter(r['form'] for r in rows)
        t={'with':counts['1'],'without':counts['0'],'n':counts['1']+counts['0'],'other':counts['x']}
        assert t==v['tally'][copy]
        if 4*t['with']>t['n'] or 4*t['other']>t['n']: ok=False
        if valid(t) and t['with']<=t['without']:
            far=True
            for key,origin in [('start',x),('end',y)]:
                few,many=([abs(r[key]-origin) for r in rows if r['form']==z] for z in ('1','0'))
                far=far and max(few)>=2000 and 2*med(few)>=med(many)
            if far: yes=True
    kept=bool(ok and yes and s['kind']=='candidate' and not s['reasons'] and v['stable']
              and not any(v['versions'].values()) and v['markers']>=10 and v['skipped']<=2*v['kept']
              and all((n or 0)<=1 for n in v['linked'].values()))
    if kept!=v['pass']: raise ValueError('support disagreement')
    return kept

passed=[]
summary=[]
for i,(s,a,v) in enumerate(zip(sites,anchors,votes,strict=True)):
    if recount(s,a,v):passed.append(i)
    summary.append(dict(place=[s['contig'],s['pos'],s['end']],legacy=s['kind'],exclusions=s['reasons'],
        left_shift=s['pos']-a['a'],unique=v['specific'],surviving=v['tally'],exact=v['pass'],selected=v['selected']))
def key(i):return tuple(summary[i]['place'])
def rank(i):return (-sum(t['n'] for t in votes[i]['tally'].values()),sites[i]['pos'])
groups=[]
for i in sorted(passed,key=key):
    c,x,y=key(i)
    if not groups or c!=key(groups[-1][0])[0] or x-max(key(j)[2] for j in groups[-1])>20000: groups.append([])
    groups[-1].append(i)
used={key(min(g,key=rank)) for g in groups}
assert used=={key(i) for i,v in enumerate(votes) if v['selected']}
result=dict(checked=len(sites),exact=len(passed),independent=True,selected=len(used),sites=summary)
if frozen:
    result['input']={p:hashlib.sha256((origin/p).read_bytes()).hexdigest() for p in ['votes.json','targets.json','anchors.json']}
    result.update(missing_sequence_fields=absent,opposite_strands=multiple)
if power:
    truth=load('truth')
    controls={item['x'] for item in truth['sites'] if item['kind']=='control'}
    positives={item['x'] for item in truth['sites'] if item['kind']=='candidate'}
    assert len(positives)==80 and len(controls)==40
    recovered={x for x in positives if any(abs(q-x)<=50 for _,q,_ in used)}
    false=[q for _,q,_ in used if all(abs(q-x)>50 for x in positives)]
    again={round((q-12500)/25000)*25000+12500 for _,q,_ in used}
    assert recovered==(again & positives) and len(used)==len(recovered)+len(false)
    result.update(depth=truth['depth'],error=truth['error'],level=truth['level'],mask=load('mask'),
                  planted=80,ordinary=40,found=len(recovered),missed=sorted(positives-recovered),
                  false=false,legacy_controls=sum(s['kind']=='control' and not s['reasons'] for s in sites))
elif sim:
    positives={'intact','shift'}
    recovered={name for name,x,y in used}
    result.update(labels=load('labels'),missed=sorted(positives-recovered),false=sorted(recovered-positives),
        passed=recovered==positives)
else:
    hits=load('../dna/work/known')['hits']
    result['hits']=[h['id'] for h in hits if any(tuple(x) in used for x in h['matches'])]
    result.update(eligible=len(hits),legacy=sum(bool(h['matches']) for h in hits),retained=len(result['hits']))
Path('index.json').write_text(json.dumps(result,indent=2)+'\n')
