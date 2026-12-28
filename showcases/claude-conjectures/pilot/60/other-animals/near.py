"""Diagnostic only. Estimate near support in the same fixed read prefixes, never call a join."""
import json
from pathlib import Path
import subprocess as sp
from collections import Counter,defaultdict
import pysam
from Bio.Seq import Seq
import re
import hashlib

raw=json.loads(Path('../raw/index.json').read_text())
assert len(raw)==3 and all(row['independent'] for row in raw)
def detect(record):
    name=record['name']
    pairs=json.loads(Path('../pairs',name+'.json').read_text())
    refs={}
    with pysam.FastxFile('../pairs/'+name+'-mic.fa.gz') as f:
        need={r['mic'] for r in pairs}
        genome={r.name:r.sequence for r in f if r.name in need}
    with open(name+'.fa','w') as panel:
        for i,r in enumerate(pairs):
            source=genome[r['mic']].upper()
            if r['strand']=='-':source=str(Seq(source).reverse_complement())
            a,b=r['i'],r['i']+len(r['piece'])
            left,right=source[max(0,a-350):a],source[b:b+350]
            assert source[a:b]==r['piece'] and left.endswith(r['left']) and right.startswith(r['right'])
            for mode,piece in [('intact',r['piece']),('joined','')]:
                tag=f'{i}-{mode}'
                print('>'+tag,left+piece+right,sep='\n',file=panel)
                refs[tag]=(len(left),len(left)+len(piece))
    [file]=Path('../ciliate-files').glob(record['run']+'*.fastq.gz')
    # Feed exactly the identities and number of bases of the first control scan.
    bases=0
    with open(name+'.sam','wb') as out,open(name+'.log','w') as log:
        proc=sp.Popen(['minimap2','-ax','map-pb','-k11','-w5','-m30','-s30','-t6','-Y',
                       '--eqx','--sam-hit-only',name+'.fa','-'],stdin=sp.PIPE,stdout=out,stderr=log)
        with pysam.FastxFile(str(file)) as fastq:
            for i,r in enumerate(fastq,1):
                proc.stdin.write(f'>{i}\n{r.sequence}\n'.encode())
                bases+=len(r.sequence)
                if i==record['reads']:break
        proc.stdin.close()
        if proc.wait()!=0 or bases!=record['bases']:raise ValueError(name)
    hits=defaultdict(set)
    # Require flanking alignments at each junction and no large local gap or mismatch burden.
    with pysam.AlignmentFile(name+'.sam','r') as f:
        for m in f.fetch(until_eof=True):
            tag=m.reference_name
            a,b=refs[tag]
            if m.reference_start>a-35 or m.reference_end<b+35:continue
            if any(n>=20 and op in (1,2,3) for op,n in m.cigartuples):continue
            length=sum(n for op,n in m.cigartuples if op in (0,1,2,7,8))
            if 5*m.get_tag('NM')>length:continue
            exact=sum(n for op,n in m.cigartuples if op==7)
            if 5*exact<4*length:raise ValueError('alignment recount')
            hits[m.query_name].add(tag)
    # Recount unique non-competing support from the plain text operations.
    recount=defaultdict(set)
    with open(name+'.sam') as f:
        for line in f:
            if line.startswith('@'):continue
            q,_,tag,pos,_,cigar=line.split('\t',6)[:6]
            ops=[(int(n),op) for n,op in re.findall(r'(\d+)([MIDNSHP=X])',cigar)]
            start=int(pos)-1
            end=start+sum(n for n,op in ops if op in 'MDN=X')
            a,b=refs[tag]
            if start>a-35 or end<b+35 or max((n for n,op in ops if op in 'IDN'),default=0)>=20:continue
            if sum(n for n,op in ops if op=='=')>=4*sum(n for n,op in ops if op in 'IDX'):recount[q].add(tag)
    assert hits==recount
    counts=Counter(next(iter(s)) for s in hits.values() if len(s)==1)
    return dict(name=name,run=record['run'],reads=i,bases=bases,ambiguous=sum(len(s)>1 for s in hits.values()),
        counts=counts,sites={k:sum(t.endswith(k) for t in counts) for k in ['intact','joined']},independent=True,
        panel_sha256=hashlib.sha256(Path(name+'.fa').read_bytes()).hexdigest())

result=[]
for r in raw:
    result.append(detect(r))
    Path('index.json').write_text(json.dumps(result,indent=2)+'\n')
