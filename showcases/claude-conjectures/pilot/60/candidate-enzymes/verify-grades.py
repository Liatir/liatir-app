"""Independent recount using raw columns, decimal arithmetic and frequency-expanded ranks."""
from pathlib import Path
from collections import defaultdict
from decimal import Decimal
from functools import lru_cache
import csv
import json
import hashlib
import re
import bisect

load=lambda s:json.loads(Path(s).read_text())
def data(path):
    with open(path) as f:yield from csv.DictReader(f,delimiter='\t')
def digest(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
original=load('../grading/index.json')
for k,h in original['outputs'].items():assert digest('../grading/'+k)==h
for d,h in original['manifests'].items():assert digest('../'+d+'/index.json')==h

def transcribed():
    for species in '12':
        for s in Path('../anonymous/set'+species+'.fa').read_text().split('>')[1:]:
            title,*letters=s.split()
            protein=''.join(letters)
            yield title,(len(protein),'*' in protein.rstrip('*'))
proteins=dict(transcribed())
ids={r['id']:r for r in data('../lock/input.tsv')}
assert proteins.keys()==ids.keys() and len(ids)==66638
for label,row in ids.items():assert int(row['length'])==proteins[label][0]
model={r['id']:r for r in data('../forming/availability.tsv')}
lookup={r['file']:k for k,r in model.items() if r['file']}
reference=load('../forming/families.json')
assert len(lookup)==sum(bool(m['file']) for m in model.values())
assert len(lookup)==load('../shapes/index.json')['queries']
def key(s):return re.split('[._]',s)[0]
for path,wanted in [('q',set(lookup)),('t',set(reference))]:
    assert {key(s.split()[1]) for s in open('../shapes/'+path+'.lookup')}==wanted
@lru_cache(maxsize=256)
def bvalues(name):
    folder='query' if name in lookup else 'reference'
    values=[]
    for line in open('../forming/'+folder+'/'+name+'.pdb'):
        fields=line.split()
        if fields[:1]==['ATOM'] and fields[2]=='CA':
            # Split the suffix independently of x, y and z, which can run together.
            values.append(Decimal(fields[-2]))
    return values

struct=set()
raw=Path('../shapes/raw.tsv').read_text().splitlines()
for line,reported in zip(raw,data('../shapes/matches.tsv'),strict=True):
    query,target,e,a,b,c,d,ql,tl,bits=line.split()
    q,t=key(query),key(target)
    assert q==reported['query'] and t==reported['target']
    ok=Decimal(e)<=Decimal('1e-4')
    for prefix,name,x,y,n in [('q',q,a,b,ql),('t',t,c,d,tl)]:
        v=bvalues(name)
        region=v[int(x)-1:int(y)]
        assert len(v)==int(n) and len(region)==int(y)-int(x)+1
        assert sum(region)*100==int(reported[prefix+'sum100'])
        if Decimal(len(region))/len(v)<Decimal('0.6') or sum(region)/len(region)<70:ok=False
    assert int(reported['pass'])==int(ok)
    if ok:struct.add((lookup[q],reference[t]))

# Build sets of accepted domains. Earliest end per step leaves the greatest possible room.
part=defaultdict(list)
headers='protein target_acc size domain query_acc length e score bias no total conditional independent bits dbias hstart hstop left right envfrom envto acc'.split()
for p in Path('../domains').glob('*.dom'):
    lines=p.read_text().splitlines()
    assert lines[-1]=='# [ok]'
    for l in lines:
        if l.startswith('#'):continue
        row=dict(zip(headers,l.split()))
        if Decimal(row['independent'])>Decimal('0.00001'):continue
        size=int(row['length'])
        amount=len(range(int(row['hstart']),int(row['hstop'])+1))
        for pct in (60,80):
            if Decimal(amount)/size>=Decimal(pct)/100:
                part[p.stem,row['protein'],row['domain'],pct].append((int(row['left']),int(row['right'])))
families={'PF13843','PF18758','PF07592','PF02735'}
def whole(group,gene,domain,pct):
    previous=0
    for block in (['PF03731',domain,'PF03730'] if domain=='PF02735' else [domain]):
        starts=part.get((group,gene,block,pct),[])
        if not any(x>previous for x,y in starts):return False
        previous=min(y for x,y in starts if x>previous)
    return True

# Reciprocal top pairs were independently reconstructed from both original directions in search.py.
partners=[]
for i in range(4):
    base='../relative-'+str(i)+'/'
    doc=load(base+'index.json')
    assert doc['independent']
    pairing=dict(l.split() for l in Path(base+'pairs.tsv').read_text().splitlines()[1:])
    assert len(pairing)==doc['pairs']
    partners.append((doc['organism'],pairing))
assert len(set(name for name,v in partners))==4
dna=defaultdict(lambda:defaultdict(set))
for label in '12':
    for l in open('../mobile-map/'+label+'.tsv'):
        element,contig,x,y,n,e,pct=l.split()
        if int(n)>=80 and Decimal(e)<=Decimal('1e-10') and Decimal(pct)>=70:
            start,end=sorted([int(x),int(y)])
            dna[contig][element].update(range(start-1,end))
mobile=set()
for r in data('../mobile-map/overlap.tsv'):
    g=r['id']
    regions=ids[g]['coordinates'].split(',')
    length=sum(len(range(*map(int,p.split('-')))) for p in regions)
    masksets=dna.get(ids[g]['contig'],{})
    inside=0
    if masksets:
        indexes=set().union(*(set(range(*map(int,p.split('-')))) for p in regions))
        inside=max(len(indexes.intersection(m)) for m in masksets.values())
    assert length==int(r['cds']) and inside==int(r['inside'])
    if inside>length/2:mobile.add(g)
totals=defaultdict(dict)
for r in data('../grading/components.tsv'):
    k,f=r['id'],r['family']
    s=k[1]
    core=int((s,k,f,60) in part)
    complete=ids[k]['partial']=='0' and not proteins[k][1] and whole(s,k,f,80)
    similar=(k,f) in struct
    agree=whole(s,k,f,60) and sum(k in mapping and whole(panel,mapping[k],f,60) for panel,mapping in partners)>=2
    expected=[core*3,int(complete)*2,int(similar)*3,int(agree)*2,-2 if k in mobile else 0]
    actual=[int(r[code]) for code in ('domain','complete','shape','relatives','mobile')]
    if actual!=expected or int(r['score'])!=sum(expected):raise ValueError((k,f))
    assert f not in totals[k]
    totals[k][f]=sum(expected)
assert totals.keys()==ids.keys()
scores={}
distribution=defaultdict(list)
for k,values in totals.items():
    assert set(values)==families
    for task in ('cutter','repair'):
        winner=max(s for f,s in values.items() if (task=='repair')==(f=='PF02735'))
        scores[k,task]=winner
        distribution[k[1],task].append(-winner)
for values in distribution.values():values.sort()
seen=set()
for row in data('../grading/anonymous.tsv'):
    k=row['id']
    assert k not in seen and row['model']==model[k]['state']
    seen.add(k)
    for task in ('cutter','repair'):
        s=scores[k,task]
        assert int(row[task])==s
        assert int(row[task+'_rank'])==bisect.bisect_right(distribution[k[1],task],-s)
assert seen==set(ids)
# Count both external genomes and the auxiliary profile panel again without scoring them.
aux=load('../grading/outgroups.json')
refs=load('../profiles/index.json')['references']
for file,published in aux['contigs'].items():
    independent={f:set() for f in families}
    for l in open('../external-map/'+file):
        q,contig,x,y,n,_,_,frame,e,bits=l.split()
        if Decimal(e)<=Decimal('0.00001') and (int(y)-int(x)+1)/int(n)>=.6:
            independent[refs[q]['family']].add(contig)
    assert published=={k:len(v) for k,v in independent.items()}
for group in ('authors','external'):
    expected={(g,f) for panel,g,f,pct in part if panel==group and pct==60 and f in families}
    if group=='external':
        for code in ('MOBILE','TRUNCATED'):
            if not any(g==code for g,f in expected):expected.add((code,None))
    assert expected=={tuple(p) for p in aux['profiles'][group]}
report=dict(checked=True,genes=len(seen),scores=len(scores),components=sum(len(v) for v in totals.values()),
            entries=len(lookup),reported_alignments=len(raw),external=True,source=digest('../grading/index.json'))
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
