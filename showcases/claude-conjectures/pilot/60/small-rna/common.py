"""Shared file formats and frozen DNA coordinate convention."""
import csv
import hashlib
import json
from pathlib import Path
from collections import Counter
import pysam

lock=Path('../c3-lock')
classes=('left','right','interior','adjacent')
sizes=range(25,33)
tr=str.maketrans('ACGT','TGCA')
def rc(s):return s.translate(tr)[::-1]
def canon(s):return min(s,rc(s))
def read(p):return json.loads(Path(p).read_text())
def save(p,obj):Path(p).write_text(json.dumps(obj,indent=2,sort_keys=True)+'\n')
def sha(p,alg='sha256'):
    with open(p,'rb') as f:return hashlib.file_digest(f,alg).hexdigest()
def rows(p):
    with open(p) as f:return list(csv.DictReader(f,delimiter='\t'))
def table(p,names,items):
    with open(p,'w') as f:
        out=csv.DictWriter(f,fieldnames=names,delimiter='\t',lineterminator='\n')
        out.writeheader()
        out.writerows(items)
def fasta(path):
    with pysam.FastxFile(str(path)) as f:
        for record in f:yield record.name,record.sequence.upper()
def reference():
    yield from fasta('../assay/genome.fa')
    forms=dict(fasta('../annotation/forms.fa.gz'))
    for r in rows('../annotation/inventory.tsv'):
        start=min(500,int(r['start']))
        form='joined' if r['form']=='D' else 'intact'
        n=0 if form=='joined' else int(r['length'])
        yield 'alt-'+r['id'],forms[r['id']+'-'+form][max(0,start-24):start+n+24]
def spans(kind,n,m):
    if kind=='mobile':return [('body',range(n-m+1))]
    a,b=100,100+n
    low=max(6,m-24)
    high=min(24,m-6)
    return [('left',range(a-high,a-low+1)),('right',range(b-high,b-low+1)),
            ('interior',range(a,b-m+1)),('adjacent',range(a-m+1)),
            ('adjacent',range(b,b+101-m))]
def group(key):return key.split('-',1)[0]
def check_lock():
    receipt=read(lock/'index.json')
    assert receipt['checked']
    for name,value in receipt['artifacts'].items():assert sha(lock/name)==value
    for name,value in receipt['sources'].items():assert sha(name)==value
    return receipt
def exposure(windows,hist):
    return sum(int(a)*hist[i] for i,a in zip(sizes,windows,strict=True))
def density(count,den):
    return round(count*1e9/den,8) if den else None
def hit(r):return r['reads']>=4 and r['different']>=2
