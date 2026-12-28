"""Build both forms, including non-reference pieces. Keep original genes separate from novel transcripts."""
import hashlib
import gzip
import json
from pathlib import Path
from collections import Counter, defaultdict
from Bio.Seq import Seq
import ahocorasick
import pysam
import csv
import re

base=Path('../dna')
if Path.cwd().name=='annotation-preview':
    # The archived lock is a test of the reconstruction code only.
    old=Path('../published-eggs')
    lock=json.load(gzip.open(old/'lock.json.gz'))['sites']
    counts=json.load(gzip.open(old/'count-ancestor.json.gz'))['counts']
    sites=[]
    for s,c in zip(lock,counts,strict=True):
        x,y=c['joined']*2,c['left']+c['right']
        if x>=6 and c['retained']>=3 and min(c['left'],c['right'])>=2 and 50*min(x,y)>=x+y:
            if s['kind']=='control' or 4*y<=x+y: sites.append(s)
else:
    if not json.loads((base/'work/check.json').read_text())['pass']: raise ValueError('reconstruction has not passed')
    sites=json.loads((base/'work/single-eggs/confirm.json').read_text())['sites']
assert Counter(s['kind'] for s in sites)=={'control':600,'candidate':543}
def file(ext):
    path=base/'inputs'/('GCA_021613535.1_ASM2161353v1_genomic.'+ext+'.gz')
    receipt=json.loads((base/(path.name+'.json')).read_text())
    if receipt['sha256']!=hashlib.sha256(path.read_bytes()).hexdigest(): raise ValueError('reference mismatch')
    return path
with pysam.FastxFile(str(file('fna'))) as f:
    genome={r.name:r.sequence.upper() for r in f}

def rc(s): return s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def canonical(s): return min(s,rc(s))
genes={}
by_chrom=defaultdict(list)
mrna=defaultdict(list)
coding=defaultdict(list)
classes=Counter()
partial=set()
with gzip.open(file('gff'),'rt') as gff,open('genes.bed','w') as bed:
    for row in gff:
        if row.startswith('#'): continue
        a=row.rstrip().split('\t')
        if len(a)!=9: continue
        contig,_,kind,lo,hi,_,strand,phase,text=a
        lo=int(lo)-1
        hi=int(hi)
        tags=dict(k.split('=',1) for k in text.split(';') if '=' in k)
        uid=tags.get('ID')
        classes[kind]+=1
        if tags.get('partial')=='true' or 'start_range' in tags or 'end_range' in tags: partial.add(uid)
        if kind=='gene':
            if uid in genes: raise ValueError('duplicate gene')
            genes[uid]=(contig,lo,hi,strand)
            by_chrom[contig].append(uid)
            print(contig,lo,hi,uid,sep='\t',file=bed)
        elif kind=='mRNA':
            mrna[tags['Parent']].append((uid,lo,hi))
        elif kind=='CDS':
            coding[tags['Parent']].append((lo,hi,phase,uid))
# Do not call an open reading frame a gene. Require a complete existing transcript model and coding sequence.
complete=defaultdict(list)
for gene,records in mrna.items():
    c,lo,hi,strand=genes[gene]
    for tx,a,b in records:
        cds=sorted(coding[tx])
        if not cds or gene in partial or tx in partial or not lo<=a<b<=hi: continue
        if any(z in partial or x<a or y>b for x,y,_,z in cds): continue
        dna=''.join(genome[c][x:y] for x,y,_,_ in cds)
        if strand=='-': dna=rc(dna)
        if len(dna)%3 or not dna.startswith('ATG') or dna[-3:] not in ('TGA','TAA','TAG'): continue
        protein=str(Seq(dna).translate())
        if '*' in protein[:-1] or 'X' in protein: continue
        complete[gene].append(tx)

patterns=ahocorasick.Automaton()
for s in sites:
    c,x,y=s['contig'],s['pos'],s['end']
    for w in [genome[c][x-35:x],genome[c][y:y+35]]:
        if len(w)!=35 or re.search('[^ACGT]',w): continue
        for seq in (w,rc(w)): patterns.add_word(seq,canonical(w))
patterns.make_automaton()
occ=Counter(w for seq in genome.values() for _,w in patterns.iter(seq))
# Complete exact matches to other annotated copies remain ambiguous even when the insertion is absent.
model=ahocorasick.Automaton()
for g in complete:
    c,x,y,_=genes[g]
    if y-x>10000: continue
    seq=genome[c][x:y]
    for w in (seq,rc(seq)): model.add_word(w,True)
if len(model): model.make_automaton()

summary=defaultdict(Counter)
interior=[]
with open('pieces.bed','w') as bed,open('inventory.tsv','w') as tab,gzip.open('forms.fa.gz','wt') as fasta:
    print('id','kind','chromosome','start','end','form','length','unique','edge','internal','complete','eligible',
          'other_model','same_discovered_piece','piece_sha256',sep='\t',file=tab)
    for i,s in enumerate(sites):
        k,c,x,y,mode=s['kind'],s['contig'],s['pos'],s['end'],s['type']
        if mode not in ('I','D') or (x==y)!=(mode=='I'): raise ValueError('coordinates')
        ref=genome[c]
        piece=ref[x:y] if mode=='D' else s['segment'].upper()
        left,right=ref[max(0,x-500):x],ref[y:y+500]
        unique=all(len(w)==35 and occ[canonical(w)]==1 for w in [left[-35:],right[:35]])
        token=f'{k}-{i:04d}'
        for form,body in [('intact',piece),('joined','')]:
            print('>'+token+'-'+form,left+body+right,sep='\n',file=fasta)
        edge=[]
        inside=[]
        if x<y: print(c,x,y,token,sep='\t',file=bed)
        for g in by_chrom[c]:
            _,a,b,_=genes[g]
            if x<=a and b<=y:
                inside.append(g)
                interior.append([g,token])
            elif a<y and b>x: edge.append(g)
        identified=[g for g in inside if complete.get(g)]
        usable=identified if unique and not re.search('[^ACGT]',piece) else []
        ambiguous=mode=='I' and bool(len(model)) and any(True for _ in model.iter(piece))
        same=piece==s['segment'].upper()
        summary[k].update(dict(total=1,insertions=int(mode=='I'),unique=int(unique),crossing=int(bool(edge)),
             internal=len(inside),complete=len(identified),eligible=len(usable),other_model=int(ambiguous),identical=int(same)))
        print(token,k,c,x,y,mode,len(piece),int(unique),','.join(edge),','.join(inside),','.join(identified),
              ','.join(usable),int(ambiguous),int(same),hashlib.sha256(piece.encode()).hexdigest(),sep='\t',file=tab)
record={'preview':Path.cwd().name=='annotation-preview','genes':len(genes),'complete_genes':len(complete),
        'summary':summary,'interior':sorted(interior),'annotation_sha256':hashlib.sha256(file('gff').read_bytes()).hexdigest()}
Path('annotation.json').write_text(json.dumps(record,indent=2)+'\n')
