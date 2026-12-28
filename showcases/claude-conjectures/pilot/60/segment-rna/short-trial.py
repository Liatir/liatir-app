"""Two full-volume simulations. Input is DNA and predeclared synthetic material only."""
from pathlib import Path
import json
import random
import resource
import subprocess as sp
import time
import bisect
import hashlib
import pysam
from collections import Counter, defaultdict

root=Path('../short-panel')
def read(p):return json.loads(Path(p).read_text())
def sha(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
idx=read(root/'index.json')
for k,f in [('chosen','chosen.json'),('words','unique.txt'),('background','background.fa'),('genome','full.fa')]:
    assert sha(root/f)==idx[k]
targets=read(root/'chosen.json')
trials={'short-one':(8632279,600352),'short-two':(13152441,600353)}
total,seed=trials[Path.cwd().name]
rng=random.Random(seed)
adapter=read('../assay/design.json')['adapter']
def rc(s):return s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def canon(s):return min(s,rc(s))
unique=set((root/'unique.txt').read_text().splitlines())
def run(name,cmd):
    t=time.monotonic()
    with open(name+'.log','w') as log:sp.run(cmd,stdout=log,stderr=sp.STDOUT,check=True)
    return dict(seconds=round(time.monotonic()-t,3),peak_kib=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)
sizes=[1,2,4,8,16,32,64,128]
classes=['left','right','interior','ordinary','matched','shuffled','repeat','flank']
meta=[]
def add(f,label,s):
    seq=(s+adapter)[:50]
    assert len(seq)==50
    f.write('@'+label+'\n'+seq+'\n+\n'+'I'*50+'\n')
begin=time.monotonic()
with open('sim.fq','w') as f:
    for kind in classes:
        for i,k in enumerate(idx['samples']['candidate']):
            source={'ordinary':idx['samples']['control'][i],'matched':'pair-'+k,'repeat':'double1'}.get(kind,k)
            m=targets[source]
            for dose in sizes:
                for j in range(dose):
                    n=rng.randrange(25,33)
                    offset=rng.randint(max(6,n-24),min(24,n-6))
                    x={'right':m['n']-offset,'interior':rng.randint(0,m['n']-n),'flank':-75}.get(kind,-offset)
                    s=m['sequence'][100+x:100+x+n]
                    if kind=='shuffled':s=''.join(rng.sample(s,len(s)))
                    reverse=bool(rng.getrandbits(1))
                    if reverse:s=rc(s)
                    add(f,'t'+str(len(meta)),s)
                    meta.append((kind,i,dose,source,s,reverse,m['x']+x,k in idx['matched']))
    # Draw background reads from masked chromosomes, including both orientations. No reserved library.
    with pysam.FastxFile(str(root/'background.fa')) as src:
        body=('N'*40).join(r.sequence for r in src)
    assert len(body)>100000000
    for i in range(total-len(meta)):
        n=rng.randrange(25,33)
        while True:
            x=rng.randrange(len(body)-n+1)
            s=body[x:x+n]
            if not set(s)-set('ACGT'):break
        if rng.getrandbits(1):s=rc(s)
        add(f,'b'+str(i),s)
generation=round(time.monotonic()-begin,3)
del body
trim=run('trim',['fastp','-i','sim.fq','-o','trim.fq','-w','4','--adapter_sequence',adapter,'--length_required','25',
                 '--disable_trim_poly_g','--dont_eval_duplication'])
fast=read('fastp.json')['summary']
assert fast['before_filtering']['total_reads']==total
cut=fast['after_filtering']['total_reads']
# Record only simulated spike alignments and aggregate background totals.
mapper=['bowtie2','-p','6','--reorder','--seed',str(seed),'-x',str(root/'genome'),'-k','2','--end-to-end',
        '-L','18','-N','0','--score-min','L,0,0','--no-hd','--no-sq','-U','trim.fq']
t=time.monotonic()
regions=defaultdict(list)
for k in idx['samples']['candidate']:
    m=targets[k]
    regions[m['c']].append((m['x'],m['x']+m['n'],k))
for c in regions:regions[c].sort()
def address(c,x,y):
    if c not in regions:return []
    items=regions[c]
    at=bisect.bisect_left(items,(x-10001,))
    seen=[]
    for j in range(at,len(items)):
        a,b,k=items[j]
        if a>=y:break
        if x<a<y:seen.append((k,'left'))
        if x<b<y:seen.append((k,'right'))
        if a<=x and y<=b:seen.append((k,'interior'))
    return seen

hits=defaultdict(list)
background=Counter()
last=None
def summarize(key,records):
    if key is None:return
    if key.startswith('t'):
        hits[int(key[1:])]=records
    else:
        if not records:background['absent']+=1
        elif len(records)>1:background['multiple']+=1
        else:
            c,x,rev,s=records[0]
            background['unique']+=1
            if address(c,x,x+len(s)) and any(canon(s[j:j+25]) in unique for j in range(len(s)-24)):background['false_vote']+=1
with open('map.log','w') as err,open('synthetic.sam','w') as out,sp.Popen(mapper,stdout=sp.PIPE,stderr=err,text=True) as proc:
    group=[]
    for line in proc.stdout:
        key,flag,c,pos,_,cigar,_,_,_,seq,rest=line.split('\t',10)
        if key!=last:
            summarize(last,group)
            last=key
            group=[]
        if key.startswith('t'):out.write(line)
        if int(flag)&4:continue
        assert cigar==str(len(seq))+'M' and '\tNM:i:0' in rest
        group.append((c,int(pos)-1,bool(int(flag)&16),seq))
    summarize(last,group)
    if proc.wait():raise ValueError('mapper')
mapping=dict(seconds=round(time.monotonic()-t,3),peak_kib=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)
assert cut==len(hits)+sum(background[k] for k in ('absent','multiple','unique'))
votes=Counter()
false=Counter()
states=defaultdict(Counter)
with open('truth.tsv','w') as f:
    print('id','class','replicate','dose','source','insert','reverse','start','paired',sep='\t',file=f)
    for j,(label,i,d,source,s,rev,x,paired) in enumerate(meta):
        print(j,label,i,d,source,s,int(rev),x,int(paired),sep='\t',file=f)
        r=hits.get(j)
        status='trimmed_out'
        if r is not None:
            status='unmapped' if not r else 'multiple' if len(r)>1 else 'outside'
            if len(r)==1:
                c,p,flip,seq=r[0]
                where=address(c,p,p+len(seq))
                if not any(canon(seq[z:z+25]) in unique for z in range(len(seq)-24)):status='ambiguous'
                elif len(where)==1:
                    if where==[(source,label)] and x==p and flip==rev and seq==(rc(s) if rev else s):
                        votes[label,i,d]+=1
                        status='correct'
                    else:
                        status='false'
                        if label!='matched' or paired:false[label,i,d]+=1
        states[label][status]+=1
def hits_at(counter,key,d):return sum(counter[key,i,d]>=4 for i in range(100))
recovery={k:[hits_at(votes,k,d) for d in sizes] for k in classes[:3]}
threshold={k:next((d for j,d in enumerate(sizes) if min(v[j:])>=95),None) for k,v in recovery.items()}
report=dict(volume=total,seed=seed,planted=len(meta),length=50,trimmed=cut,background=background,matched=len(idx['matched']),
            samples=100,sizes=sizes,states=states,recovery=recovery,threshold=threshold,
            false_calls={k:[hits_at(false,k,d) for d in sizes] for k in classes},generation=generation,trim=trim,map=mapping,
            reads_per_second=round(cut/mapping['seconds'],1),seconds=round(time.monotonic()-begin,3))
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
