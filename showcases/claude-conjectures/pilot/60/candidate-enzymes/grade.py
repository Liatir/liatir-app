"""Score sealed anonymous inputs. A second script reconstructs every component before release."""
from collections import Counter, defaultdict
from pathlib import Path
from Bio import SeqIO
from itertools import product
import csv
import hashlib
import json

def sha(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(Path(p).read_text())
def rows(p):
    with open(p) as f:yield from csv.DictReader(f,delimiter='\t')
def check(p,h):
    if sha(p)!=h:raise ValueError('digest: '+str(p))
def save(p,obj):Path(p).write_text(json.dumps(obj,indent=2)+'\n')

# These snapshots were published before the first structural comparison.
snapshots={
    'domains':'7cd3f5f086f2eee95a4fd6aaf75fdf40df8fac456ba97fb9f85972912383e0b0',
    'mobile-map':'fd08c63e89a41870ebba0b8abc27061293747e63fea7898bedf84bff9f46610f',
    'relative-0':'9bcaa1b4ca372ad77de58a5715572639a250c496e0da32cba482d0ac2cc55d8c',
    'relative-1':'6713f42cb0c08086cdd2968c5daa2083187e4bbad46e2ff95279b2d7617177bb',
    'relative-2':'b85c08497ad4b2a62997ae696711840b723f830e72aee6b1608841fd50fc19fe',
    'relative-3':'896fc10cb3064fe303367ec829238e54107c998bc3e6e794e0ef5a105f80dbfe',
    'external-map':'05d9e7036c55c86ade7dc68333fdc712c154fe27f12cffd7d3e9eac653c6df57'
}
for stem in [*snapshots,'forming','shapes']:
    base=Path('..')/stem
    if stem in snapshots:check(base/'index.json',snapshots[stem])
    doc=read(base/'index.json')
    for key,h in doc['receipts' if stem=='forming' else 'files'].items():check(base/key,h)
    snapshots[stem]=sha(base/'index.json')
check('../features/inputs.json','1780826e2c87cb1d65019387ce69946f6d6fcd1f6db452954e0183065a00309d')
source=read('../features/inputs.json')
check('../lock/input.tsv',source['input.tsv'])
for key in ('../outgroups/ifp2.fa','../profiles/structural.fa'):check(key,source[key])
check('../profiles/index.json','d8aca85dc743cd8d06f3dc82ffae54a3e3249cd9f68be5b4a3f2991cd3deb5d1')
genes={r['id']:r for r in rows('../lock/input.tsv')}
intact=set()
for k,n in [('1',39642),('2',26996)]:
    path='../anonymous/set'+k+'.fa'
    check(path,source[path])
    lengths={}
    for seq in SeqIO.parse(path,'fasta'):
        lengths[seq.id]=len(seq)
        if genes[seq.id]['partial']=='0' and '*' not in str(seq.seq).rstrip('*'):intact.add(seq.id)
    assert len(lengths)==n and lengths=={g:int(r['length']) for g,r in genes.items() if g.startswith('S'+k)}

cores=['PF13843','PF18758','PF07592','PF02735']
required={k:[k] for k in cores}
required['PF02735']=['PF03731','PF02735','PF03730']
hits=defaultdict(list)
for path in sorted(Path('../domains').glob('*.dom')):
    if path.name not in read('../domains/index.json')['files']:raise ValueError(path)
    for line in open(path):
        if line.startswith('#'):continue
        row=line.split()
        if float(row[12])>1e-5:continue
        start,end=map(int,row[17:19])
        length=int(row[16])-int(row[15])+1
        hits[path.stem,row[0],row[3]].append((start,end,length,int(row[5])))

def segments(panel,protein,family,percent):
    return [(x,y) for x,y,n,size in hits.get((panel,protein,family),[]) if 100*n>=percent*size]

def ordered(panel,protein,family,percent):
    blocks=[segments(panel,protein,k,percent) for k in required[family]]
    return any(all(a[1]<b[0] for a,b in zip(parts,parts[1:])) for parts in product(*blocks))

mates=defaultdict(list)
for i in range(4):
    name='../relative-'+str(i)+'/'
    profile=read(name+'index.json')
    assert profile['independent']
    for r in rows(name+'pairs.tsv'):
        assert r['relative'].startswith(profile['organism']+'_') and r['id'].startswith('S'+profile['set'])
        mates[r['id']].append((profile['organism'],r['relative']))
repeat={r['id']:int(r['inside'])*2>int(r['cds']) for r in rows('../mobile-map/overlap.tsv')}
models={r['id']:r for r in rows('../forming/availability.tsv')}
assert models.keys()==repeat.keys()==genes.keys()
family=read('../forming/families.json')
match=defaultdict(set)
for r in rows('../shapes/matches.tsv'):
    if int(r['pass']):match[r['query']].add(family[r['target']])
def evaluate(g,f):
    p=g[1]
    core=bool(segments(p,g,f,60))
    complete=g in intact and core and ordered(p,g,f,80)
    similar=f in match.get(models[g]['file'],set())
    conserved=core and ordered(p,g,f,60) and len({panel for panel,protein in mates[g] if ordered(panel,protein,f,60)})>=2
    return (3*core,2*complete,3*similar,2*conserved,-2*repeat[g])

scores={}
frequencies=defaultdict(Counter)
with open('components.tsv','w') as f:
    print('id','family','domain','complete','shape','relatives','mobile','score',sep='\t',file=f)
    for gene in sorted(genes):
        result={}
        for code in cores:
            terms=evaluate(gene,code)
            result[code]=sum(terms)
            print(gene,code,*terms,result[code],sep='\t',file=f)
        scores[gene]=[max(result[k] for k in cores[:3]),result[cores[3]]]
        for j,s in enumerate(scores[gene]):frequencies[gene[:2],j][s]+=1
def rank(g,i):
    return sum(count for score,count in frequencies[g[:2],i].items() if score>=scores[g][i])
with open('anonymous.tsv','w') as f:
    print('id','model','cutter','cutter_rank','repair','repair_rank',sep='\t',file=f)
    for g,(a,b) in scores.items():
        print(g,models[g]['state'],a,rank(g,0),b,rank(g,1),sep='\t',file=f)

# Outgroups and the known moth protein are a separate panel without ranks.
aux=defaultdict(list)
for panel,p,k in hits:
    if panel not in ('authors','external') or k not in cores:continue
    if segments(panel,p,k,60):aux[panel].append([p,k])
for seq in SeqIO.parse('../outgroups/ifp2.fa','fasta'):
    if not any(k==seq.id for k,_ in aux['external']):aux['external'].append([seq.id,None])
for label in ['authors','external']:aux[label].sort()
save('outgroups.json',dict(profiles=aux,contigs=read('../external-map/index.json')['contigs']))
save('index.json',dict(genes=len(genes),manifests=snapshots,outputs={n:sha(n) for n in ('anonymous.tsv','components.tsv','outgroups.json')}))
