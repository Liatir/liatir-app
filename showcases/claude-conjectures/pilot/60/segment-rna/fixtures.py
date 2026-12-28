"""Artificial messages, short end fragments and negative controls. No library reads."""
from pathlib import Path
import random
import gzip
import json
import csv
import hashlib
from Bio import SeqIO
from Bio.Seq import Seq
import pysam
import subprocess as sp
from collections import Counter

source=Path('../prepare')
meta=json.loads((source/'index.json').read_text())
assert meta['independent']
seed=600326
rng=random.Random(seed)
random_dna=lambda n:''.join(rng.choices('ACGT',k=n))
def perm(s):return ''.join(rng.sample(s,len(s)))
def rc(s):return str(Seq(s).reverse_complement())
def fasta(p):
    with pysam.FastxFile(str(p)) as f:return {r.name:r.sequence for r in f}

messages=fasta(source/'messages.fa')
families=fasta(source/'families.fa')
annotation=Path('../annotation')
if not json.loads((annotation/'index.json').read_text())['containment_agrees']: raise ValueError('site lock')
rows=list(csv.DictReader(open(annotation/'inventory.tsv'),delimiter='\t'))
known=[]
for k,v in sorted(meta['placements'].items()):
    if not v['eligible']:continue
    if any(v['contig']==row['chromosome'] and v['start']<int(row['end'])+500
           and v['end']>int(row['start'])-500 for row in rows): continue
    known.append(k)
    if len(known)==3:break

# Positive and negative segments have identical length and nucleotide counts.
piece=random_dna(1400)
def contig():
    return random_dna(2300)+perm(piece)+random_dna(2300)
regions={k:contig() for k in ['core','edge','around','dna','readthrough','repeat','ordinary','matched','flank','end']}
regions['repeat2']=regions['repeat']
junctions={'core':(2775,3225),'edge':(2075,2375),'around':(2300,3700),'repeat':(2775,3225)}
for k,(x,y) in junctions.items():
    s=regions[k]
    regions[k]=s[:x]+'GT'+s[x+2:y-2]+'AG'+s[y:]
regions['repeat2']=regions['repeat']
regions['background']=random_dna(250000)
with open('genome.fa','w') as f:
    with gzip.open('../dna/inputs/GCA_021613535.1_ASM2161353v1_genomic.fna.gz','rt') as g:
        for line in g:f.write(line)
    f.write('\n')
    with open(source/'background.fa') as g:
        for line in g:f.write(line)
    for k,s in regions.items():print('>'+k,s,sep='\n',file=f)
with open('junctions.tab','w') as f:
    for key,(a,b) in junctions.items():print(key,a+1,b,'+',sep='\t',file=f)
    print('repeat2',2776,3225,'+',sep='\t',file=f)

# Stagger true copy starts. A template never contributes two votes.
ordinary={}
for name,(x,y) in junctions.items():
    seq=regions[name]
    ordinary[name]=[seq[x-i:x]+seq[y:y+100-i] for i in range(20,81)]
ordinary['dna']=[regions['dna'][k:k+100] for k in range(2740,2880)]
ordinary['readthrough']=[regions['readthrough'][k:k+100] for k in range(2210,2281)]
for k in ('matched','ordinary'):
    ordinary[k]=[regions[k][i:i+100] for i in range(2400,2450)]
ordinary['shuffled']=[perm(s) for s in ordinary['core']]
for key in known:
    ordinary[key]=[messages[key][i:i+100] for i in range(len(messages[key])-99)]

adapter='TGGAATTCTCGGGTGCCAAGGAACTCCAGTCAC'
def write(out,identifier,seq):
    print('@'+identifier,seq,'+','I'*len(seq),sep='\n',file=out)
with open('long.fq','w') as f:
    for label,seqs in ordinary.items():
        for i in range(128):
            write(f,f'{label}|{i}',rng.choice(seqs))
short={}
for k in ['end','flank','repeat','matched','ordinary']:
    offsets={'end':[2300,3700],'flank':[1000],'repeat':[2300],'matched':[2300],'ordinary':[3700]}[k]
    for i,x in enumerate(offsets):
        tag=['left','right'][i] if k=='end' else k
        short[tag]=[regions[k][x-z:x-z+n] for n in range(25,33) for z in range(5,n-4)]
short['shuffled']=[perm(s) for s in short['left']]
for name,seq in families.items():
    short[name]=[rc(seq[i:i+29]) for i in range(len(seq)-28) if set(seq[i:i+29])<=set('ACGT')]
with open('small.fq','w') as f:
    for name,pool in short.items():
        for i in range(128):
            seq=rng.choice(pool)
            if name in ('left','right') and i%2:seq=rc(seq)
            write(f,f'{name}|{i}',(seq+adapter)[:50])
with open('families.fa','w') as f:
    for k,s in families.items():print('>'+k,s,sep='\n',file=f)
Path('design.json').write_text(json.dumps(dict(known=known,seed=seed,adapter=adapter,junctions=junctions,
    ordinary=list(ordinary),short=list(short),expected=128,sha256=hashlib.sha256(Path('genome.fa').read_bytes()).hexdigest()),indent=2)+'\n')
