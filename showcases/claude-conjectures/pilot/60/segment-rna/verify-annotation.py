"""Independent interval containment and original-form reconstruction."""
import subprocess as sp
from pathlib import Path
import gzip
import json
import csv
import hashlib
from Bio import SeqIO
from collections import Counter

data=json.loads(Path('annotation.json').read_text())
# Use the original GFF coordinates in bedtools, separately from the gene parser.
with gzip.open('../dna/inputs/GCA_021613535.1_ASM2161353v1_genomic.gff.gz','rt') as source, open('gene-records.gff','w') as out:
    for l in source:
        if not l.startswith('#') and l.split('\t')[2]=='gene': out.write(l)
matches=sp.check_output(['bedtools','intersect','-a','gene-records.gff','-b','pieces.bed','-f','1','-wa','-wb'],text=True)
inside=[]
for line in matches.splitlines():
    a=line.split('\t')
    ident=next(s[3:] for s in a[8].split(';') if s.startswith('ID='))
    inside.append([ident,a[-1]])
if sorted(inside)!=data['interior']: raise ValueError('gene containment')
with gzip.open('forms.fa.gz','rt') as f:
    rebuilt=SeqIO.to_dict(SeqIO.parse(f,'fasta'))
with gzip.open('../dna/inputs/GCA_021613535.1_ASM2161353v1_genomic.fna.gz','rt') as f:
    reference=SeqIO.to_dict(SeqIO.parse(f,'fasta'))
counts=Counter()
for r in csv.DictReader(open('inventory.tsv'),delimiter='\t'):
    x,y=int(r['start']),int(r['end'])
    chrom=str(reference[r['chromosome']].seq[max(x-500,0):y+500]).upper()
    intact,joined=[str(rebuilt[r['id']+'-'+s].seq) for s in ['intact','joined']]
    cut=min(500,x)
    length=int(r['length'])
    if intact[:cut]+intact[cut+length:]!=joined or (intact if x!=y else joined)!=chrom: raise ValueError('form')
    if hashlib.sha256(intact[cut:cut+length].encode()).hexdigest()!=r['piece_sha256']: raise ValueError('piece')
    counts[r['kind']]+=1
if counts!={'candidate':543,'control':600} or len(rebuilt)!=2*sum(counts.values()): raise ValueError('denominator')
data['verified_forms']=len(rebuilt)
data['containment_agrees']=True
data['bedtools']=sp.check_output(['bedtools','--version'],text=True).strip()
if not data['preview']:
    preview=json.loads(Path('../annotation-preview/index.json').read_text())
    data['published_agreement']=all(data[k]==preview[k] for k in ['summary','interior','genes','complete_genes','verified_forms'])
    if not data['published_agreement']: raise ValueError('publication disagreement')
Path('index.json').write_text(json.dumps(data,indent=2)+'\n')
