"""Independent fixed-width genome scan and explicit interval classification."""
from collections import Counter,defaultdict
from Bio import SeqIO
from Bio.Seq import reverse_complement
import gzip
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def orientation(s):
    return min(s,reverse_complement(s))
def region(i,m,n):
    if i<0 or i+m>n+200:return None
    if i+m<=100 or i>=100+n:return 'adjacent'
    if 100<=i and i+m<=100+n:return 'interior'
    boundary=100 if i<100 else 100+n
    if min(boundary-i,i+m-boundary)>=6 and max(boundary-i,i+m-boundary)<=24:
        return 'left' if boundary==100 else 'right'
    return None

def verify():
    receipt=read('draft.json')
    seq=read('sequences.json')
    windows=read('windows.json')
    with gzip.open('../annotation/forms.fa.gz','rt') as f:
        forms={r.id:str(r.seq).upper() for r in SeqIO.parse(f,'fasta')}
    headers=rows('sites.tsv')
    others=[]
    targets={}
    for r in headers:
        k=r['id']
        n=int(r['length'])
        edge=min(int(r['start']),500)
        insert=int(r['end'])==int(r['start'])
        assert insert==(r['form']=='I')
        name=k+('-intact' if insert else '-joined')
        others.append(forms[name][max(0,edge-24):edge+24+(n if insert else 0)])
        body=forms[k+'-intact'][max(0,edge-100):edge+n+100]
        usable=r['unique']=='1' and n>=100 and len(body)==n+200 and set(body)<=set('ACGT')
        overlap=any(other['id']!=k and other['chromosome']==r['chromosome']
            and min(int(other['end']),int(r['end']))+200>max(int(other['start']),int(r['start'])) for other in headers)
        if usable and not overlap:targets[k]=body
    for r in SeqIO.parse('../assay/genome.fa','fasta'):
        if r.id.startswith('mobile_'):targets['mobile-'+r.id[7:]]=str(r.seq).upper()
    lookup={}
    for s in targets.values():
        for i in range(len(s)-24):
            w=s[i:i+25]
            if set(w)<=set('ACGT'):
                b=reverse_complement(w)
                lookup[b]=lookup[w]=min(w,b)
    tally=Counter()
    def scan(s):
        for i in range(len(s)-24):
            tag=lookup.get(s[i:i+25])
            if tag:tally[tag]+=1
    for record in SeqIO.parse('../assay/genome.fa','fasta'):scan(str(record.seq).upper())
    for s in others:scan(s)
    distinct={k for k,v in tally.items() if v==1}
    assert distinct==set(Path('unique.txt').read_text().splitlines())
    metrics={}
    for k,s in targets.items():
        mobile=k.startswith('mobile-')
        n=len(s)-200
        ok=[int(lookup.get(s[i:i+25]) in distinct) for i in range(len(s)-24)]
        win={label:[] for label in (['body'] if mobile else classes)}
        for m in sizes:
            counter=Counter()
            for i in range(len(s)-m+1):
                if not any(ok[i:i+m-24]):continue
                if mobile and set(s[i:i+m])-set('ACGT'):continue
                label='body' if mobile else region(i,m,n)
                if label:counter[label]+=1
            for label in win:win[label].append(counter[label])
        if not mobile and any(min(v)==0 for v in win.values()):
            assert k not in seq
            continue
        assert seq[k]==s and windows[k]==win
        if not mobile:
            metrics[k]=(n,sum(c in 'GC' for c in s[100:-100])/n,sum(ok[100:-100])/(n-24))
    assert set(seq)==set(windows) and len(seq)==len(metrics)+88
    pool=sorted(k for k in metrics if k.startswith('control-'))
    pairs=[]
    for k in sorted(x for x in metrics if x.startswith('candidate-')):
        n,g,u=metrics[k]
        choices=[]
        for j in pool:
            l,h,v=metrics[j]
            if max(l,n)/min(l,n)<=1.25 and max(abs(g-h),abs(u-v))<=0.05:
                choices.append((abs(g-h)+abs(u-v)+abs(n-l)/max(n,l),j))
        if choices:
            selected=min(choices)[1]
            pairs.append((k,selected))
            pool.remove(selected)
    assert pairs==[(p['candidate'],p['control']) for p in rows('pairs.tsv')]
    assert len(pairs)==receipt['paired']
    assert region(94,25,100)=='left' and region(95,25,100) is None
    assert region(176,30,100)=='right' and region(175,32,100) is None
    assert region(100,25,100)=='interior' and region(75,25,100)=='adjacent'
    receipt.update(checked=True,independent_starts=True)
    save('index.json',receipt)
if __name__=='__main__':verify()
