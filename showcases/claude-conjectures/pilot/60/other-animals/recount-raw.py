"""Re-scan both strands from the original files. Use an anchor index independent of the full-word scanner."""
from pathlib import Path
import ahocorasick
import gzip
import json
import concurrent.futures
import hashlib

rc=lambda s:s.translate(str.maketrans('ACTG','TGAC'))[::-1]
def check(row):
    name=row['name']
    pairs=json.loads(Path('../pairs',name+'.json').read_text())
    [path]=Path('../ciliate-files').glob(row['run']+'*.fastq.gz')
    anchors={}
    for i,r in enumerate(pairs):
        for s in [r['left'],r['right']]:
            for a in [s,rc(s)]: anchors.setdefault(a,set()).add(i)
    index=ahocorasick.Automaton()
    for a,h in anchors.items(): index.add_word(a,h)
    index.make_automaton()
    counts=[{'left':0,'right':0,'intact':0,'joined':0} for _ in pairs]
    with gzip.open(path,'rb') as f,gzip.open(name+'.hits.tsv.gz','rt') as original:
        bases=0
        for num in range(1,row['reads']+1):
            ident=f.readline().split()[0][1:].decode()
            seq=f.readline().strip().decode().upper()
            if f.readline()[:1]!=b'+' or len(f.readline().strip())!=len(seq): raise ValueError(ident)
            bases+=len(seq)
            found=[]
            targets=set().union(*(s for _,s in index.iter(seq)))
            if not targets: continue
            strands=(seq,rc(seq))
            for i in sorted(targets):
                r=pairs[i]
                a,b,c=r['left'],r['piece'],r['right']
                for label,test in [('intact',a+b+c),('joined',a+c),('left',a+b[:35]),('right',b[-35:]+c)]:
                    if any(test in s for s in strands):
                        counts[i][label]+=1
                        found.append(f'{i}:{label}')
            if found:
                old=original.readline().rstrip().split('\t')
                if old!=[str(num),ident,','.join(found),seq]: raise ValueError('Different read identity')
        if original.readline() or bases!=row['bases'] or counts!=row['counts']: raise ValueError('Different raw support')
    row['independent']=True
    row['totals']={k:sum(c[k] for c in counts) for k in counts[0]}
    row['places']={k:sum(c[k]>0 for c in counts) for k in counts[0]}
    return row
with concurrent.futures.ProcessPoolExecutor(3) as pool:
    verified=list(pool.map(check,json.loads(Path('first.json').read_text())))
Path('index.json').write_text(json.dumps(verified,indent=2)+'\n')
