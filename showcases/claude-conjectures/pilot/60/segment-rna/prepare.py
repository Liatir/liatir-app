"""Control reference sources for A. No study library or target counts."""
import hashlib
from pathlib import Path
import gzip
import json
import csv
from collections import Counter,defaultdict
import re
import subprocess as sp
from Bio import SeqIO
import pysam

sources=Path('../sources')
def check(p,digest):
    if hashlib.sha256(p.read_bytes()).hexdigest()!=digest: raise ValueError('checksum '+str(p))
    return p

def control(group,name,digest):
    r=next(r for r in json.loads((sources/group/'requests.json').read_text()) if r['label']==name and r['status']==200)
    return check(sources/group/r['file'],digest)

rna=control('transcripts','messages','61a5e5d4a1ad35f3052436608f4c5db84cee7509a7183d471e534c8d5f921404')
mobile=control('retrieval','mobile','39157cd8ae3fc3e78cd10fa8edbd4bcacf83c230849371ba738ce13a4d8198bb')
elements=control('retrieval','elements','611f36b80599622d313d6e640d81528cd3823cacf039abb7efb6c4fe08c74518')
messages=SeqIO.to_dict(SeqIO.parse(rna,'genbank'))
te=SeqIO.to_dict(SeqIO.parse(mobile,'fasta'))
features=SeqIO.to_dict(SeqIO.parse(elements,'genbank'))
assert len(messages)==13 and len(te)==88 and len(features)==9
athena=features['DQ138287.1']
[feature]=[v for v in athena.features if v.qualifiers.get('mobile_element_type')==['transposon:Athena']]
assert str(feature.extract(athena.seq))==str(te[athena.id].seq[:1043])
assert 'Avmar1' in te['DQ138283.1'].description
with open('families.fa','w') as f:
    print('>Athena',feature.extract(athena.seq),'>Avmar1',te['DQ138283.1'].seq,sep='\n',file=f)
with open('messages.fa','w') as f:
    for acc,r in sorted(messages.items()):
        if len(r)>=400 and not re.search('[^ACGT]',str(r.seq)): print('>'+acc,r.seq,sep='\n',file=f)
source=Path('../dna/inputs/GCA_021613535.1_ASM2161353v1_genomic.fna.gz')
check(source,json.loads((source.parent.parent/(source.name+'.json')).read_text())['sha256'])
url='https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/'
panels={}
with open('background.fa','w') as out:
    for label,code,digest in [
        ('ecoli','000/005/845/GCF_000005845.2_ASM584v2','c13d459b5caa702ff7e1f26fe44b8ad7'),
        ('chlorella','000/147/415/GCF_000147415.1_v_1.0','afd30206d24e23029f318fb83d274981')]:
        full=url+code+'/'+code.split('/')[-1]+'_genomic.fna.gz'
        p=Path(label+'.fa.gz')
        sp.run(['curl','-fsSL','--retry','3','--max-time','420',full,'-o',str(p)],check=True)
        if hashlib.md5(p.read_bytes()).hexdigest()!=digest:raise ValueError(label)
        panels[label]=dict(url=full,md5=digest,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
        with pysam.FastxFile(str(p)) as f:
            for r in f:print('>'+label+'_'+r.name,r.sequence.upper(),sep='\n',file=out)
    for k,r in te.items():print('>mobile_'+k,r.seq,sep='\n',file=out)
with open('transcripts.sam','w') as sam,open('placement.log','w') as log:
    sp.run(['minimap2','-ax','splice:hq','-uf','-t','4',str(source),'messages.fa'],stdout=sam,stderr=log,check=True)
maps={}
with pysam.AlignmentFile('transcripts.sam','r') as sam:
    for m in sam.fetch(until_eof=True):
        if m.is_unmapped or m.is_secondary or m.is_supplementary:continue
        fraction=m.query_alignment_length/m.query_length
        maps[m.query_name]=dict(contig=m.reference_name,start=m.reference_start,end=m.reference_end,
            mapq=m.mapping_quality,fraction=round(fraction,4),spliced=any(o==3 for o,n in m.cigartuples),
            eligible=m.mapping_quality>=30 and fraction>=.9 and any(o==3 for o,n in m.cigartuples))

rows=list(csv.DictReader(open(sources/'review/rna.tsv'),delimiter='\t'))
assert len(rows)==len(set(r['run'] for r in rows))==155
roles=defaultdict(Counter)
eligible=defaultdict(set)
with open('roles.tsv','w') as out:
    print('run','project','sample','label','role','flags',sep='\t',file=out)
    for r in rows:
        f=set(r['flags'].split('; '))
        project=r['project']
        if 'trial' in f:role='timing only'
        elif 'reserved' in f:role='short reserved'
        elif f & {'replay','linked exclusion'}:role='previous or linked'
        elif r['name']!='Adineta vaga':role='other species'
        elif f!={'verify specimen and strain'}:role='review linkage'
        else:role='check DNA identity'
        if role=='check DNA identity':eligible[project].add(r['biosample'])
        roles[project][role]+=1
        print(r['run'],project,r['biosample'],r['alias'],role,r['flags'],sep='\t',file=out)
report=dict(references=panels,placements=maps,transcripts=len(messages),mobile=len(te),
            roles=roles,sample_ids={k:len(v-{''}) for k,v in eligible.items()})
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
