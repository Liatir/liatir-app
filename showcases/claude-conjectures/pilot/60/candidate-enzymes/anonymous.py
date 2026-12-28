"""Identify the complete control gene denominators and anonymous inputs. No ranks."""
from pathlib import Path
import gzip
import json
import re
import csv
from collections import defaultdict, Counter
from Bio import SeqIO
import hashlib

def sha(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
dna=Path('../assembly-files')
access=Path('../access')
source=Path('../fixed')
check=json.loads((dna/'index.json').read_text())
refseq=json.loads((source/'refseq.json').read_text())
manifest=json.loads((source/'catalogue.json').read_text())
for item in check['transfers']:
    assert sha(dna/item['file'])==item['sha256']
report={}
with open('genes.tsv','w') as dst,open('controls.fa','w') as db:
    print('anonymous','set','accession','gene','partial','length','models','sequence','contig','coordinates','alternates',sep='\t',file=dst)
    for i,(species,m) in enumerate(manifest['releases'].items(),1):
        release=m['refseq']
        table=access/(species+'.tsv')
        aa=access/(species+'.faa.gz')
        assert sha(table)==m['table_sha256'] and sha(aa)==refseq['releases'][release]['sha256']
        with gzip.open(aa,'rt') as f:seqs={r.id:str(r.seq).rstrip('*').upper() for r in SeqIO.parse(f,'fasta')}
        rows={r['protein']:r for r in csv.DictReader(open(table),delimiter='\t')}
        assert len(rows)==len(seqs)==m['proteins'] and rows.keys()==seqs.keys()
        coords=defaultdict(list)
        partial=set()
        chrom={}
        genes=defaultdict(set)
        verify=defaultdict(set)
        path=dna/(release+'_genomic.gff.gz')
        with gzip.open(path,'rt') as g:
            for line in g:
                if line.startswith('#'):continue
                c,_,kind,x,y,_,strand,phase,text=line.rstrip('\n').split('\t')
                if kind!='CDS':continue
                a=dict(pair.split('=',1) for pair in text.split(';') if '=' in pair)
                p=a.get('protein_id')
                if not p:continue
                gene=re.search(r'GeneID:(\d+)',a['Dbxref']).group(1)
                genes[gene].add(p)
                if a.get('partial')=='true' or 'start_range' in a or 'end_range' in a:partial.add(p)
                assert chrom.setdefault(p,c)==c
                coords[p].append((int(x)-1,int(y)))
        with gzip.open(path,'rt') as g:
            for line in g:
                if '\tCDS\t' not in line or 'protein_id=' not in line:continue
                ident=re.search(r'protein_id=([^;\s]+)',line).group(1)
                verify[re.search(r'GeneID:(\d+)',line).group(1)].add(ident)
        if genes!=verify or coords.keys()!=seqs.keys():
            raise ValueError([species,len(genes),len(verify),len(coords),len(seqs),sorted(seqs.keys()-coords.keys())[:3]])
        def order(p):return (p in partial,-len(seqs[p]),p)
        count=Counter()
        with open('set'+str(i)+'.fa','w') as fasta:
            for j,(gene,forms) in enumerate(sorted(genes.items()),1):
                p,*alts=sorted(forms,key=order)
                agree=sorted(forms-partial) or sorted(forms)
                assert p==next(x for x in agree if len(seqs[x])==max(len(seqs[r]) for r in agree))
                code=f'S{i}G{j:05}'
                r=rows[p]
                assert hashlib.sha256(seqs[p].encode()).hexdigest()==r['sha256']
                print(code,i,p,gene,int(p in partial),len(seqs[p]),r['linked'],r['sha256'],chrom[p],
                      ','.join(f'{a}-{b}' for a,b in sorted(coords[p])),','.join(alts),sep='\t',file=dst)
                print('>'+code,seqs[p],sep='\n',file=fasta)
                count.update(dict(genes=1,partial=int(p in partial),linked=int(bool(r['linked'])),other_proteins=len(alts)))
        for p,s in seqs.items():print('>'+p,s,sep='\n',file=db)
        with open(Path('../sources/mapping')/(m['uniprot']+'-1.txt')) as f:
            for rec in SeqIO.parse(f,'fasta'):print('>'+rec.id.split('|')[1],str(rec.seq).rstrip('*'),sep='\n',file=db)
        assert count['genes']+count['other_proteins']==m['proteins']
        report[species]=dict(assembly=release,stats=count,anonymous=sha('set'+str(i)+'.fa'),proteins=m['proteins'])
Path('index.json').write_text(json.dumps(dict(sets=report,table=sha('genes.tsv'),filter=sha('controls.fa'),agreed=True),indent=2)+'\n')
