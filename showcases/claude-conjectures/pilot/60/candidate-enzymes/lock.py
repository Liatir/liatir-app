"""Freeze the blinded score inputs, holdout key, and external specificity controls."""
from pathlib import Path
import gzip
import json
import re
import hashlib
import csv
from collections import defaultdict
from Bio import SeqIO
import subprocess as sp

def sha(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(path):return json.loads(Path(path).read_text())
def rows(path):return list(csv.DictReader(open(path),delimiter='\t'))
base=Path('../anonymous')
anon=load(base/'index.json')
assert sha(base/'genes.tsv')==anon['table'] and anon['agreed']
panel=load('../profiles/index.json')
assert len(panel['references'])==21
candidates=rows(base/'genes.tsv')
genes={r['accession']:r for r in candidates}
assert len(genes)==len(candidates)==sum(i['stats']['genes'] for i in anon['sets'].values())
known={'PiggyMac':'XP_001449211.1','Tpb1':'XP_012654321.1','Tpb2':'XP_001030237.2','Ku80c':'XP_001426860.1'}
sources={'PiggyMac':'XP_001449211.1','Tpb1':'BAI68043.1','Tpb2':'BAI68044.1','Ku80c':'PTET.51.1.P1140146'}
desc={}
for name,m in anon['sets'].items():
    path=Path('../access')/(name+'.faa.gz')
    with gzip.open(path,'rt') as f:
        for record in SeqIO.parse(f,'fasta'):desc[record.id]=record.description
assert genes.keys()==desc.keys()
# Select unrelated labels only before anonymization. Proteins remain in the full denominator.
house=re.compile(r'kinase|ribosomal protein|myosin|kinesin|dynein|ATP synthase|tubulin|aminoacyl|RNA polymerase|chaperone|ubiquitin',re.I)
repair=re.compile(r'Ku70|Ku80|Ku 70|Ku 80|DNA ligase|DNA repair|RAD51|RAD50|XRCC',re.I)
mobile=re.compile(r'transposase|transposable element|retroelement',re.I)
negative=re.compile(r'hypothetical|unknown|uncharacterized|transposase|repair|partial|endonuclease',re.I)
held={}
taken=set(known.values())
for key,acc in known.items():
    g=genes[acc]
    size=int(g['length'])
    pool=[p for p,t in desc.items() if p not in taken and house.search(t) and not negative.search(t) and
          genes[p]['partial']=='0' and genes[p]['set']==g['set'] and abs(int(genes[p]['length'])-size)<=size*.05]
    controls=sorted(pool,key=lambda p:(abs(int(genes[p]['length'])-size),p))[:10]
    taken.update(controls)
    held[key]=dict(release=acc,source=sources[key],name=g['anonymous'],length=size,controls=controls)
classes=defaultdict(list)
for i in ('1','2'):
    eligible=sorted(p for p,r in genes.items() if r['set']==i and p not in known.values())
    for label,pat in [('repair',repair),('mobile',mobile)]:
        classes[i+'-'+label]=[p for p in eligible if pat.search(desc[p])][:20]
    classes[i+'-partial']=[p for p in eligible if genes[p]['partial']=='1'][:20]
    assert classes[i+'-partial']
with open('secondary.tsv','w') as f:
    print('label','accession','anonymous','length','description',sep='\t',file=f)
    for group,ids in list(classes.items())+[(k+'-length',d['controls']) for k,d in held.items()]:
        for p in ids:
            print(group,p,genes[p]['anonymous'],genes[p]['length'],desc[p],sep='\t',file=f)
with open('input.tsv','w') as f:
    print('id','partial','length','contig','coordinates',sep='\t',file=f)
    for r in candidates:
        print(*(r[k] for k in ('anonymous','partial','length','contig','coordinates')),sep='\t',file=f)
with open('model-map.tsv','w') as f:
    print('id','protein','models','sequence',sep='\t',file=f)
    for r in candidates:print(*(r[k] for k in ('anonymous','accession','models','sequence')),sep='\t',file=f)
for control in held.values():assert control['name'] in {r['id'] for r in rows('input.tsv')}
assert sha('../profiles/members.tsv')==panel['list_sha256']
files=['input.tsv','model-map.tsv','secondary.tsv','../profiles/structural.fa','../element-files/elements.fa',
       '../outgroups/ifp2.fa','../anonymous/set1.fa','../anonymous/set2.fa']
for k,meta in panel['profiles'].items():
    hmm=Path('../profiles')/(k+'.hmm')
    assert sha(hmm)==meta['digest']
    files.append(str(hmm))
for m in load('../relative-files/index.json')['transfers']:
    f='../relative-files/'+m['file']
    assert sha(f)==m['sha256']
    files.append(f)
# Verify a second implementation of CDS/length agreement separately for each test organism.
stats={}
for i in ['1','2']:
    proteins={r.id:str(r.seq) for r in SeqIO.parse(base/('set'+i+'.fa'),'fasta')}
    expected={r['id']:int(r['length']) for r in rows('input.tsv') if r['id'].startswith('S'+i+'G')}
    assert {k:len(v) for k,v in proteins.items()}==expected
    stats[i]=dict(genes=len(expected),no_link=sum(not r['models'] for r in candidates if r['set']==i))
report=dict(heldout=held,specificity_counts={k:len(v) for k,v in classes.items()},
    controls=stats,inputs={k:sha(k) for k in files},diamond=sp.check_output(['diamond','version'],text=True).strip())
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
