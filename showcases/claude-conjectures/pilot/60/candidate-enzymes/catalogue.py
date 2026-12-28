"""Determine the universe and model coverage before any score is computed."""
import csv
import gzip
import json
import hashlib
from pathlib import Path
import subprocess as sp
import re
from collections import defaultdict, Counter
from urllib.parse import urljoin
from Bio import SeqIO
from Bio.Seq import Seq

sources=Path('../sources')
def get(group,label):
    d=sources/group
    row=next(r for r in reversed(json.loads((d/'requests.json').read_text())) if r['label']==label and r['status']==200)
    data=(d/row['file']).read_bytes()
    if hashlib.sha256(data).hexdigest()!=row['sha256']: raise ValueError(label)
    return data.decode()

def fetch(url,md5=None):
    f=Path(url.split('/')[-1])
    sp.run(['curl','-fsSL','--retry','3','--max-time','350','-o',str(f),url],check=True)
    raw=f.read_bytes()
    if md5 and hashlib.md5(raw).hexdigest()!=md5: raise ValueError(url)
    receipts.append(dict(url=url,md5=md5,size=len(raw),sha256=hashlib.sha256(raw).hexdigest()))
    return f

def read(f):
    with (gzip.open(f,'rt') if str(f).endswith('.gz') else open(f)) as stream:
        return {r.id:str(r.seq).upper().rstrip('*') for r in SeqIO.parse(stream,'fasta')}

def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()

receipts=[]
panels={}
for name,proteome,release in [('Paramecium','UP000000600','GCF_000165425.1_ASM16542v1'),
                              ('Tetrahymena','UP000009168','GCF_000189635.1_JCVI-TTA1-2.2')]:
    raw=get('panel-links',proteome)
    records={r['Entry']:r for r in csv.DictReader(raw.splitlines(),delimiter='\t',quoting=csv.QUOTE_NONE)}
    uni=defaultdict(list)
    for k,s in read(sources/'mapping'/(proteome+'-1.txt')).items():
        acc=k.split('|')[1]
        if acc not in records: raise ValueError('release drift')
        uni[digest(s)].append(acc)
    proteins=read('../refseq/'+release+'.faa')
    complete={}
    links={}
    table=[]
    for acc,s in sorted(proteins.items()):
        entries=sorted(uni[digest(s)])
        usable=[u for u in entries if records[u]['AlphaFoldDB']]
        table.append((acc,len(s),digest(s),','.join(entries),','.join(usable)))
        if entries: complete[acc]=entries
        if usable: links[acc]=usable
    with open(name+'.tsv','w') as f:
        print('protein','length','sha256','identical','linked',sep='\t',file=f)
        for row in table: print(*row,sep='\t',file=f)
    panels[name]=dict(uniprot=proteome,refseq=release,proteins=len(proteins),sequences=len(set(proteins.values())),
                      exact_links=len(links),exact_sequences=len(complete),accessions=len(records),
                      linked_models=len(set(u for v in links.values() for u in v)),
                      table_sha256=hashlib.sha256(Path(name+'.tsv').read_bytes()).hexdigest())
    relatives=json.loads(get('panel-links',name))['results']
    panels[name]['relatives']=[[r['id'],r.get('taxonomy',{}).get('scientificName'),r.get('proteinCount')] for r in relatives[:24]]
    with open(name+'.models','w') as f:
        for u in sorted(set(u for v in links.values() for u in v)): print(u,file=f)

base='https://tet.ciliate.org/common/downloads/tet/latest/'
name='Tetrahymena_thermophila_protein_v6.fasta'
if '/common/downloads/tet/latest/'+name not in get('model-links','tet-current'): raise ValueError('unlisted release')
models=read(fetch(base+name))
controls=read(sources/'mapping'/'controls-1.txt')
if len(models)<10000: raise ValueError('not a complete release')
alternative={}
for k in ('BAI68043.1','BAI68044.1'):
    s=controls[k]
    alternative[k]=dict(exact=[m for m,x in models.items() if s==x],
                        contained=[[m,len(x)] for m,x in models.items() if len(x)>=.8*len(s) and x in s])

# The older genome can have a feature table but no translated models.
vaga={}
for group,key in [('mapping','ref'),('references','oldref')]:
    d=sources/group
    req=next(r for r in json.loads((d/'requests.json').read_text()) if r['label']==key and r['status']==200)
    files={r.split()[-1].removeprefix('./'):r.split()[0] for r in get(group,key).splitlines() if r.strip()}
    info={}
    for file,md in files.items():
        if not file.endswith(('_protein.faa.gz','_genomic.gff.gz')): continue
        path=fetch(urljoin(req['request']['url'],file),md)
        if 'protein.faa' in file:
            info['proteins']=len(read(path))
            continue
        types=Counter()
        ids=set()
        aliases=defaultdict(set)
        with gzip.open(path,'rt') as f:
            for line in f:
                if line.startswith('#'): continue
                a=line.rstrip().split('\t')
                if len(a)!=9: continue
                types[a[2]]+=1
                attrs=dict(v.split('=',1) for v in a[8].split(';') if '=' in v)
                if a[2]=='gene': ids.add(attrs.get('ID'))
                if a[2]=='mRNA': aliases[attrs.get('Parent')].add(attrs.get('ID'))
        info.update(features=dict(types),genes=len(ids),genes_with_multiple_transcripts=sum(len(v)>1 for v in aliases.values()))
    vaga[key]=info

report={'releases':panels,'TGD_v6':{'proteins':len(models),'matches':alternative},'vaga':vaga,'receipts':receipts}
Path('catalogue.json').write_text(json.dumps(report,indent=2)+'\n')
