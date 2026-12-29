"""Test numeric scaffold aliases against the author CDS translations and the assembly record."""
from pathlib import Path
import gzip
import re
import hashlib
import json
from collections import defaultdict, Counter
from Bio import SeqIO
from Bio.Seq import Seq
import pysam

root=Path('../outgroups')
label=json.loads((root/'index.json').read_text())
for item in label['receipts']:
    with (root/item['name']).open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==item['sha256']
def alias(k):
    # Both files use identifiers such as 001F vs 000001F. Test this exact mapping only.
    m=re.fullmatch(r'0*(\d+)(F\S*)',k)
    return (str(int(m[1]))+m[2]) if m else k
genome={}
with pysam.FastxFile(str(next(root.glob('GCA_025*.gz')))) as f:
    for r in f:
        m=re.search(r'OHJ7i3n10 ([^,]+),',r.comment)
        assert m
        ident=alias(m[1])
        if ident in genome: raise ValueError('nonunique alias')
        genome[ident]=(r.name,r.sequence.upper())
parts=defaultdict(list)
with next(root.glob('*.gff')).open() as f:
    for line in f:
        if line.startswith('##FASTA'):break
        row=line.strip().split('\t')
        if len(row)!=9 or row[2]!='CDS':continue
        parent=re.search(r'(?:^|;)Parent=([^;]+)',row[-1])
        if parent:
            for tx in parent[1].split(','):parts[tx].append((row[0],int(row[3])-1,int(row[4]),row[6]))
proteins={r.id:str(r.seq).rstrip('*') for r in SeqIO.parse(next(root.glob('*.fasta')),'fasta')}
counts=Counter()
with open('translations.tsv','w') as f,open('verified.fa','w') as fa:
    print('model','scaffold','accession','status','sha256',sep='\t',file=f)
    for tx,records in sorted(parts.items()):
        c,_,_,strand=records[0]
        if any((row[0],row[3])!=(c,strand) for row in records):raise ValueError(tx)
        src,ref=genome.get(alias(c),('',''))
        aa=proteins[tx]
        if not ref:status='unmatched'
        elif len(ref)<max(b for _,a,b,_ in records):status='outside'
        else:
            dna=Seq(''.join(ref[a:b] for _,a,b,_ in sorted(records)))
            if strand=='-':dna=dna.reverse_complement()
            first=str(dna[:len(dna)//3*3].translate()).rstrip('*')
            # Translate each oriented exon separately through a second sequence extraction.
            fragments=[Seq(ref[a:b]) for _,a,b,_ in sorted(records,reverse=strand=='-')]
            second=Seq('').join([s.reverse_complement() if strand=='-' else s for s in fragments])
            assert dna==second
            if first==aa and len(dna)%3==0:
                status='exact'
                print('>'+tx,aa,sep='\n',file=fa)
            else:status='different'
        print(tx,c,src,status,hashlib.sha256(aa.encode()).hexdigest(),sep='\t',file=f)
        counts[status]+=1
assert len(parts)==len(proteins)==17419
Path('index.json').write_text(json.dumps(dict(author_models=len(parts),counts=counts,verified=hashlib.sha256(Path('verified.fa').read_bytes()).hexdigest()),indent=2)+'\n')
