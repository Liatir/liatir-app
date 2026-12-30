"""Detect broken file guards and recover planted strand, boundary and repeat controls."""
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from trimming import primary,recount,adapter,test
from placement import count
from independent import recount as verify
import gzip
import random

test()
check_lock()
rng=random.Random(600361)
primer='TGGAATTCTCGGGTGCCAAGGAACTCCAGTCAC'
sites=read(lock/'sequences.json')
tags=set((lock/'unique.txt').read_text().splitlines())
keys=[k for k in sites if k.startswith('candidate-')]
for key in keys:
    s=sites[key]
    planted={}
    for label,starts in spans('candidate',len(s)-200,25):
        eligible=sorted({s[i:i+25] for i in starts if canon(s[i:i+25]) in tags})
        if len(eligible)>=2:planted[label]=eligible[:2]
    if set(planted)==set(classes):break
assert set(planted)==set(classes)
with gzip.open('artificial.fq.gz','wt') as out:
    def write(i,seq,quality='I'*50):
        print('@fixture'+str(i),(seq+primer)[:50],'+',quality,sep='\n',file=out)
    for i in range(200000):
        write(i,''.join(rng.choices('ACGT',k=rng.randrange(25,33))))
    i=200000
    for a,b in planted.values():
        for w in [a,a,rc(b),rc(b)]:
            write(i,w)
            i+=1
    for name,seq in fasta('../assay/families.fa'):
        write(i,seq[:29])
        i+=1
    repeat=next(s for k,s in fasta('../assay/genome.fa') if k=='repeat')
    write(i,repeat[:27])
    write(i+1,planted['left'][0],'!'*50)
path='artificial.fq.gz'
a=adapter(path)
assert a==primer[:12]
result=primary(path,a,i+2)
assert recount(path,a)==result and result['status']['quality']>=1
save('qc.json',result)
count()
verify()
r=read('totals.json')[key]
assert all(v['reads']==4 and v['different']==2 and v['plus']==v['minus']==2 and hit(v) for v in r.values())
assert all(v>=1 for v in read('background.json')['family'].values())
assert repeat[:27] not in read('placements.json')
assert not hit(dict(reads=8,different=1)) and not hit(dict(reads=3,different=3))
save('index.json',dict(checked=True,planted=key,counts=r,adapter=a,negative_controls=True,lock=sha(lock/'index.json')))
