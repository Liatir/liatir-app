"""Lock the DNA endpoints and background before artificial small RNA trials."""
import json
import random
import csv
from collections import Counter
from pathlib import Path
import hashlib
import pysam
import subprocess as sp
import shutil
import ahocorasick

seed=600351
rng=random.Random(seed)
def dna(n):return ''.join(rng.choices('ACGT',k=n))
def shuffled(s):return ''.join(rng.sample(s,len(s)))
def rc(s):return s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def canon(s):return min(s,rc(s))
def read(p):return json.loads(Path(p).read_text())
a=read('../assay/index.json')
assert a['independent'] and a['short_pass']
assert read('../annotation/index.json')['containment_agrees']
with pysam.FastxFile('../annotation/forms.fa.gz') as f:forms={r.name:r.sequence for r in f}
rows=list(csv.DictReader(open('../annotation/inventory.tsv'),delimiter='\t'))
assert Counter(r['kind'] for r in rows)=={'candidate':543,'control':600}
masks={}
table={}
pool={'candidate':[],'control':[]}
shutil.copyfile('../assay/genome.fa','full.fa')
with open('full.fa','a') as dest:
    for r in rows:
        k,c,x,y,n=r['id'],r['chromosome'],int(r['start']),int(r['end']),int(r['length'])
        masks.setdefault(c,[]).append((max(0,x-500),y+500))
        cut=min(500,x)
        intact=forms[k+'-intact']
        # Only alternative bases and 24 flanking bases. Every alternate 25-mer crosses or lies inside.
        alt=(intact if x==y else forms[k+'-joined'])[max(0,cut-24):cut+24+(n if x==y else 0)]
        print('>alt-'+k,alt,sep='\n',file=dest)
        if r['unique']!='1' or cut<100 or len(intact)<cut+n+100 or n<100 or set(intact[cut-100:cut+n+100])-set('ACGT'):continue
        model=dict(c='alt-'+k if x==y else c,x=24 if x==y else x,n=n,sequence=intact[cut-100:cut+n+100])
        pool[r['kind']].append(k)
        table[k]=model
    samples={k:rng.sample(sorted(v),100) for k,v in pool.items()}
    for k in samples['candidate']:
        obj=table[k]
        s=obj['sequence']
        n=obj['n']
        # Equal length and base composition. Repeat burden and unique words are checked below.
        m=dna(100)+shuffled(s[100:100+n])+dna(100)
        table['pair-'+k]=dict(c='pair-'+k,x=100,n=n,sequence=m)
        print('>pair-'+k,m,sep='\n',file=dest)
    s=dna(700)
    for k in ('double1','double2'):
        print('>'+k,s,sep='\n',file=dest)
    table['double1']=dict(c='double1',x=100,n=500,sequence=s)

chosen={k:table[k] for k in samples['candidate']+samples['control']+['pair-'+k for k in samples['candidate']]+['double1']}
words={}
for k,m in chosen.items():
    s=m['sequence']
    words[k]=[canon(s[i:i+25]) for i in range(76,len(s)-100)]
patterns=ahocorasick.Automaton()
for seq in words.values():
    for w in seq:
        patterns.add_word(w,w)
        patterns.add_word(rc(w),w)
patterns.make_automaton()
occ=Counter()
with pysam.FastxFile('full.fa') as f,open('background.fa','w') as bg:
    for r in f:
        seq=r.sequence.upper()
        occ.update(w for _,w in patterns.iter(seq))
        if r.name.startswith('CP'):
            body=bytearray(seq,'ascii')
            for x,y in masks.get(r.name,[]):
                y=min(y,len(seq))
                body[x:y]=b'N'*(y-x)
            print('>'+r.name,body.decode(),sep='\n',file=bg)
for k,wl in words.items():
    if any(occ[w]<1 for w in wl):raise ValueError('word missing '+k)
    m=chosen[k]
    m['unique']=sum(occ[w]==1 for w in wl)/len(wl)
    m['repeated']=sum(occ[w]>1 for w in wl)/len(wl)
    m['bases']=dict(Counter(m['sequence'][100:-100]))
matched=[]
for k in samples['candidate']:
    m,p=chosen[k],chosen['pair-'+k]
    assert m['n']==p['n'] and m['bases']==p['bases']
    if abs(m['unique']-p['unique'])<=.05 and abs(m['repeated']-p['repeated'])<=.05:matched.append(k)
assert matched and chosen['double1']['unique']==0
Path('unique.txt').write_text(''.join(w+'\n' for w,n in sorted(occ.items()) if n==1))
Path('chosen.json').write_text(json.dumps(chosen))
with open('build.log','w') as f:
    sp.run(['bowtie2-build','--threads','5','full.fa','genome'],check=True,stdout=f,stderr=sp.STDOUT)
def digest(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
report=dict(samples=samples,seed=seed,eligible={k:len(v) for k,v in pool.items()},matched=matched,
            genome=digest('full.fa'),chosen=digest('chosen.json'),words=digest('unique.txt'),background=digest('background.fa'))
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
