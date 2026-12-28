"""Read the same bounded prefix per run. Every hit must be in the original letters."""
from pathlib import Path
import concurrent.futures
import json
import hashlib
import ahocorasick
import pysam
import gzip

runs={'bleph':'ERR6548140','tet':'SRR15687574','para':'ERR15934781'}
root=Path('../ciliate-files')
verified=json.loads((root/('verified.json' if (root/'verified.json').exists() else 'index.json')).read_text())
rc=lambda s:s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def scan(name):
    [filename]=verified[runs[name]]
    pairs=json.loads(Path('../pairs',name+'.json').read_text())
    patterns={}
    for i,r in enumerate(pairs):
        l,p,t=r['left'],r['piece'],r['right']
        for k,w in [('joined',l+t),('intact',l+p+t),('left',l+p[:35]),('right',p[-35:]+t)]:
            for seq in [w,rc(w)]: patterns.setdefault(seq,[]).append((i,k))
    automaton=ahocorasick.Automaton()
    for word,hits in patterns.items(): automaton.add_word(word,hits)
    automaton.make_automaton()
    rows=[dict.fromkeys(['joined','intact','left','right'],0) for _ in pairs]
    reads=bases=long_enough=0
    with pysam.FastxFile(str(root/filename)) as f,gzip.open(name+'.hits.tsv.gz','wt') as out:
        for record in f:
            seq=record.sequence.upper()
            bases+=len(seq)
            reads+=1
            long_enough+=len(seq)>=70
            found=set(h for _,hits in automaton.iter(seq) for h in hits)
            if found:
                for i,k in found: rows[i][k]+=1
                print(reads,record.name,','.join(f'{i}:{k}' for i,k in sorted(found)),seq,sep='\t',file=out)
            if bases>=4_000_000_000: break
    return dict(name=name,run=runs[name],reads=reads,bases=bases,at_least_70=long_enough,counts=rows,
                hits_sha256=hashlib.sha256(Path(name+'.hits.tsv.gz').read_bytes()).hexdigest())

with concurrent.futures.ProcessPoolExecutor(3) as pool:
    records=list(pool.map(scan,runs))
Path('first.json').write_text(json.dumps(records,indent=2)+'\n')
