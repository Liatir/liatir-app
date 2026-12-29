"""Separate the input digests from the answer key. No score available at this stage."""
import csv
import json
import re
import hashlib
from pathlib import Path
from Bio import SeqIO
from collections import defaultdict

def sha(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(p):return json.loads(Path(p).read_text())
path=Path('../lock/index.json')
assert sha(path)=='293d04067687f0919ba3eccc99cb32ce118a600c3f089c886a53f2f7571ad301'
manifest=load(path)
inputs={k:v for k,v in manifest['inputs'].items() if k not in ('secondary.tsv','model-map.tsv')}
for k,v in inputs.items():assert sha(path.parent/k)==v
inputs['../aliases/verified.fa']='2e17a78eea120cfa9244ba73c73c72e72ff5d1d99fe4b2048304d663e93b3c65'
assert sha('../aliases/verified.fa')==inputs['../aliases/verified.fa']
Path('inputs.json').write_text(json.dumps(inputs,indent=2)+'\n')
# Supplementary source only. Retain the empty RefSeq control lists.
names={r.id.split('|')[1]:r.description.split(' OS=')[0].split(' ',1)[-1] for r in SeqIO.parse('../sources/mapping/UP000000600-1.txt','fasta')}
genes={r['protein']:r for r in csv.DictReader(open('../access/Paramecium.tsv'),delimiter='\t')}
identifiers={r['protein']:r['id'] for r in csv.DictReader(open('../lock/model-map.tsv'),delimiter='\t')}
house=re.compile(r'kinase|ribosomal protein|myosin|kinesin|dynein|ATP synthase|tubulin|aminoacyl|RNA polymerase|chaperone|ubiquitin',re.I)
negative=re.compile(r'hypothetical|unknown|uncharacterized|transposase|repair|partial|endonuclease',re.I)
used={r['release'] for r in manifest['heldout'].values()}
known=defaultdict(list)
for key in ('PiggyMac','Ku80c'):
    size=manifest['heldout'][key]['length']
    selected=[]
    for p,r in genes.items():
        delta=abs(int(r['length'])-size)
        if p in used or delta*20>size:continue
        for acc in r['identical'].split(','):
            label=names.get(acc,'')
            if house.search(label) and not negative.search(label):
                selected.append((delta,p,acc,label))
                break
    for _,p,acc,label in sorted(selected)[:10]:
        used.add(p)
        known[key].append([p,identifiers[p],acc,label,int(genes[p]['length'])])
Path('index.json').write_text(json.dumps(dict(sha256=sha('inputs.json'),supplementary=known),indent=2)+'\n')
