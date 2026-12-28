"""Positive planted and ordinary differences, at the benchmark depths only."""
from pathlib import Path
import gzip
import json
import random
import statistics
import time
import hashlib
import re
import subprocess as sp
import pysam
import numpy as np
from Bio.Seq import Seq

def load(a):return json.loads(Path('../'+a+'/index.json').read_text())
assert load('traps')['passed'] and load('caps')['all_ends'] and not load('caps')['unexplained']
assert load('exact-audit')['independent'] and load('exact-audit')['legacy']>=47
assert load('vaga-review')['independent']
assert load('elegans-review')['independent'] and load('elegans-review')['candidates']==0
assert all(x['independent'] for x in load('raw'))
_,d,level=Path.cwd().name.split('-')
depth=int(d)
if depth not in (20,30,40) or level not in ('low','high'): raise ValueError('trial')
with pysam.FastxFile('../dna/inputs/SRR35653256_subreads.fastq.gz') as f:
    q=[]
    phred=np.power(10.,-np.arange(94)/10)
    for i,r in enumerate(f):
        if i>=10000:break
        q.append(float(phred[np.frombuffer(r.quality.encode(),np.uint8)-33].mean()))
assert len(q)==10000
error=sorted(q)[2499 if level=='low' else 7499]
# Random segments and spacers with 30% GC. Keep reference generation independent of depth.
rng=np.random.default_rng(606026)
length=3000000
def letters(n):return rng.choice(np.frombuffer(b'ACGT',dtype='S1'),size=n,p=[.35,.15,.15,.35]).tobytes().decode()
ref=letters(length)
sites=[]
for i in range(120):
    x=12500+i*25000
    sites.append(dict(x=x,segment=letters(150+50*(i%7)),kind='control' if i%3==2 else 'candidate'))
Path('test.fa').write_text('>panel\n'+ref+'\n')
def mutate(seq,p):
    buf=np.frombuffer(seq.encode(),dtype='S1').copy()
    change=rng.choice(len(seq),rng.binomial(len(seq),p),replace=False)
    buf[change]=np.frombuffer(buf[change].tobytes().translate(bytes.maketrans(b'ACGT',b'CGTA')),dtype='S1')
    return buf.tobytes().decode()
second=mutate(ref,.014)
seed=600000+2*depth+int(level=='high')
rng=np.random.default_rng(seed)
start=time.monotonic()
reads=0
total=0
with open('molecules.fa','w') as f:
    for copy,seq in enumerate((ref,second)):
        for _ in range(round(depth*length/10000)):
            n=int(rng.integers(8000,12001))
            x=int(rng.integers(0,length-n+1))
            s=seq[x:x+n]
            site=sites[x//25000]
            p=site['x']-x
            if 0<p<n:
                if (site['kind']=='control' and copy==1) or (site['kind']=='candidate' and rng.random()<.06):
                    s=s[:p]+site['segment']+s[p:]
            s=mutate(s,error)
            if rng.random()<.5:s=str(Seq(s).reverse_complement())
            print('>read'+str(reads),s,sep='\n',file=f)
            reads+=1
            total+=len(s)
with open('map.log','w') as log:
    mm=sp.Popen(['minimap2','-ax','map-hifi','--secondary=no','-Y','-Q','-t','4','test.fa','molecules.fa'],stdout=sp.PIPE,stderr=log)
    sp.run(['samtools','view','-h','-F','0x104','-q','30','-o','reads.sam','-'],stdin=mm.stdout,check=True)
    if mm.wait()!=0:raise ValueError('mapping')
Path('truth.json').write_text(json.dumps(dict(depth=depth,level=level,error=error,seed=seed,reads=reads,bases=total,
    seconds=round(time.monotonic()-start,3),length=length,sites=sites))+'\n')
