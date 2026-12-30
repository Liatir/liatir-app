"""Verify the frozen DNA, tag every readable start, then match ordinary sites."""
from pathlib import Path
import math
import ahocorasick
from collections import defaultdict, Counter
import hashlib
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def digest(s):return hashlib.sha256(s.encode()).hexdigest()
a=read('../annotation/index.json')
assert a['containment_agrees'] and a['verified_forms']==2286
assert read('../assay/index.json')['short_pass'] and read('../assay/index.json')['independent']
assert sha('../assay/genome.fa')==read('../assay/design.json')['sha256']
assert sha('../inputs.tsv')=='bd96fc31a516ba78773444de4ff6b3511ea88758c4bdd2b8794462d9ac5e94d5'
assert a['annotation_sha256']=='d800aee38732ee599d5c5034b91d4d84f294e51a8f69c1ab112c195d27b87ef4'
inventory=rows('../annotation/inventory.tsv')
assert len({r['id'] for r in inventory})==1143
forms=dict(fasta('../annotation/forms.fa.gz'))
intervals=defaultdict(list)
accepted={}
why={}
regions={}
mobile=[]
for k,s in fasta('../assay/genome.fa'):
    if k.startswith('mobile_'):
        label='mobile-'+k[7:]
        mobile.append(dict(id=label,length=len(s),sha256=digest(s)))
        regions[label]=s
assert len(mobile)==88
for r in inventory:
    key=r['id']
    x,y,n=int(r['start']),int(r['end']),int(r['length'])
    cut=min(500,x)
    intervals[r['chromosome']].append((key,x-100,y+100))
    seq=forms[key+'-intact']
    assert forms[key+'-joined']==seq[:cut]+seq[cut+n:]
    assert digest(seq[cut:cut+n])==r['piece_sha256']
    if r['unique']!='1':why[key]='ambiguous anchors'
    elif cut<100 or len(seq)<cut+n+100 or n<100:why[key]='short region'
    elif set(seq[cut-100:cut+n+100])-set('ACGT'):why[key]='ambiguous letters'
    else:accepted[key]=seq[cut-100:cut+n+100]
assert Counter(map(group,accepted))=={'candidate':539,'control':587}
for chrom,items in intervals.items():
    for k,x,y in items:
        if k in accepted and any(x<v and u<y and j!=k for j,u,v in items):
            why[k]='overlap'
            del accepted[k]
regions.update(accepted)

def counts():
    machine=ahocorasick.Automaton()
    for seq in regions.values():
        for i in range(len(seq)-24):
            w=seq[i:i+25]
            if not set(w)-set('ACGT'):
                v=canon(w)
                machine.add_word(w,v)
                machine.add_word(rc(w),v)
    machine.make_automaton()
    occur=Counter()
    for name,s in reference():occur.update(v for _,v in machine.iter(s))
    return occur
occ=counts()
words={w for w,n in occ.items() if n==1}
Path('unique.txt').write_text(''.join(k+'\n' for k in sorted(words)))
del occ
def flags(s):
    return ''.join('1' if canon(s[i:i+25]) in words else '0' for i in range(len(s)-24))
sites={}
windows={}
out=[]
features={}
for k,s in sorted(regions.items()):
    kind=group(k)
    n=len(s) if kind=='mobile' else len(s)-200
    bits=flags(s)
    missing=set(s)-set('ACGT')
    win=defaultdict(lambda:[0]*8)
    for m in sizes:
        for label,starts in spans(kind,n,m):
            win[label][m-25]+=sum('1' in bits[i:i+m-24] and
                (not missing or not set(s[i:i+m])-set('ACGT')) for i in starts)
    if kind!='mobile':
        if not all(min(nums)>0 for nums in win.values()):
            why[k]='insufficient readable starts'
            continue
        core=s[100:-100]
        features[k]=(n,(core.count('G')+core.count('C'))/n,bits[100:100+n-24].count('1')/(n-24))
    windows[k]=dict(win)
    sites[k]=s
    for label,nums in win.items():
        out.append(dict(id=k,region=label,**{str(m):nums[m-25] for m in sizes}))
pool={k for k in features if group(k)=='control'}
pairs=[]
for k in sorted(features):
    if group(k)!='candidate':continue
    n,g,u=features[k]
    options=[]
    for j in pool:
        l,h,v=features[j]
        if max(n,l)*4<=5*min(n,l) and abs(g-h)<=.05 and abs(u-v)<=.05:
            options.append((abs(g-h)+abs(u-v)+abs(n-l)/max(n,l),j))
    if options:
        delta,j=min(options)
        pool.remove(j)
        pairs.append(dict(candidate=k,control=j,distance=round(delta,9)))
paired={e[k] for e in pairs for k in ['candidate','control']}
for r in inventory:
    k=r['id']
    r['reason']=why.get(k,'paired' if k in paired else 'eligible unpaired')
    r['gc'],r['unique_fraction']=[round(x,9) for x in features[k][1:]] if k in features else ('','')
table('sites.tsv',list(inventory[0]),inventory)
table('pairs.tsv',['candidate','control','distance'],pairs)
table('mobile.tsv',['id','length','sha256'],mobile)
table('starts.tsv',list(out[0]),out)
save('sequences.json',sites)
save('windows.json',windows)
files=['sites.tsv','pairs.tsv','mobile.tsv','starts.tsv','sequences.json','windows.json','unique.txt']
sources=['../annotation/'+f for f in ['inventory.tsv','forms.fa.gz','genes.bed','index.json']]+[
         '../assay/'+f for f in ['genome.fa','families.fa','design.json','index.json']]
save('draft.json',dict(inputs=sha('../inputs.tsv'),eligible=Counter(map(group,features)),paired=len(pairs),
    states={g:Counter(r['reason'] for r in inventory if r['kind']==g) for g in ['candidate','control']},
    unique_words=len(words),sources={p:sha(p) for p in sources},artifacts={p:sha(p) for p in files}))
