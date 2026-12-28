"""Independently verify pairs in both published sequences and a labelled mixture."""
from pathlib import Path
import gzip
import json
import random

report=json.loads(Path('pairs.json').read_text())
rc=lambda s:''.join({'A':'T','C':'G','G':'C','T':'A'}.get(c,'N') for c in reversed(s))
def selected(path,ids):
    result={}
    keep=None
    with gzip.open(path,'rt') as f:
        for line in f:
            if line[0]=='>':
                key=line[1:].split()[0]
                keep=[] if key in ids else None
                if keep is not None: result[key]=keep
            elif keep is not None: keep.append(line.strip().upper())
    return {key:''.join(val) for key,val in result.items()}

rng=random.Random(606012)
for name,item in report.items():
    pairs=json.loads(Path(name+'.json').read_text())
    genomes={key:selected(name+'-'+key+'.fa.gz',{r[key] for r in pairs}) for key in ('mic','mac')}
    records=[]
    for i,r in enumerate(pairs):
        q=genomes['mic'][r['mic']]
        if r['strand']=='-': q=rc(q)
        t=genomes['mac'][r['mac']]
        x,y,n=r['i'],r['j'],len(r['piece'])
        # Use the actual contiguous reference letters, never the detector's assembled query.
        if q[x-35:x+n+35]!=r['left']+r['piece']+r['right'] or t[y-35:y+35]!=r['left']+r['right']:
            raise ValueError((name,i))
        if q[x-1]==q[x+n-1]: raise ValueError('ambiguous left boundary')
        for label,seq in [('intact',q[x-35:x+n+35]),('joined',t[y-35:y+35]),
                          ('cap',t[y-35:y]+'TTAGGC'*7),('extra',t[y-35:y]+'N'+t[y:y+35])]:
            records.append((i,label,rc(seq) if rng.getrandbits(1) else seq))
    rng.shuffle(records)
    hits=[]
    for i,label,seq in records:
        observed=[(j,k) for j,r in enumerate(pairs) for k,v in [('joined',''),('intact',r['piece'])]
                  if any(r['left']+v+r['right'] in s for s in [seq,rc(seq)])]
        hits.append((i,label,observed))
    Path(name+'.mixture.json').write_text(json.dumps(hits)+'\n')
    correct=sum(obs==[(i,l)] for i,l,obs in hits if l in ('joined','intact'))
    false=sum(bool(obs) for i,l,obs in hits if l in ('cap','extra'))
    item.update(verified=len(pairs),found=correct,false=false,pass_mixture=bool(pairs) and correct==2*len(pairs) and not false)
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
