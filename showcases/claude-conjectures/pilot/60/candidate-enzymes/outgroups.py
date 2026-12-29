"""Verify outgroup assemblies, author annotations and external negative controls. No score."""
from pathlib import Path
import json
import hashlib
from Bio import SeqIO
from Bio.Seq import Seq
from collections import defaultdict, Counter
import subprocess as sp
import re
import pysam

root=Path('../sources')
def sha(p,name='sha256'):
    with open(p,'rb') as f:return hashlib.file_digest(f,name).hexdigest()
def get(group,k):
    src=root/group
    row=next(x for x in json.loads((src/'requests.json').read_text()) if x['label']==k and x['status']==200)
    f=src/row['file']
    assert sha(f)==row['sha256']
    return f
receipts=[]
def fetch(name,url,md5):
    if not url.startswith(('https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/','https://zenodo.org/api/records/10912388/files/')):
        raise ValueError(url)
    sp.run(['curl','-fsSL','--max-time','540','--retry','2','-o',name,url],check=True)
    assert sha(name,'md5')==md5
    receipts.append(dict(name=name,url=url,md5=md5,sha256=sha(name),size=Path(name).stat().st_size))
    Path('receipts.json').write_text(json.dumps(receipts,indent=2)+'\n')
report={}
def check_origin():
    animal=SeqIO.read(get('outgroup-records','mobile-origin'),'genbank')
    protein=next(f for f in animal.features if f.type=='CDS')
    assert animal.id=='J04364.2' and protein.qualifiers['protein_id']==['AAA87375.2']
    seq=str(protein.extract(animal.seq).translate(cds=True))
    assert seq==protein.qualifiers['translation'][0]
    db={r.id:str(r.seq) for r in SeqIO.parse(get('outgroup-annotations','moth-proteins'),'genbank')}
    assert db['AAA87375.2']==seq and len(seq)==594
    other=db['6X67_C']
    assert len(other)==len(seq)
    Path('ifp2.fa').write_text('>MOBILE\n'+seq+'\n>TRUNCATED\n'+seq[:198]+'\n')
    return dict(identity='AAA87375.2',length=len(seq),sha256=hashlib.sha256(seq.encode()).hexdigest(),
                structure='6X67_C',differences=[i+1 for i,(a,b) in enumerate(zip(other,seq)) if a!=b])
report['origin']=check_origin()
for i,code in enumerate(['GCA_025491095.1','GCA_019059635.1']):
    rec=json.loads(get('panel-design',code).read_text())['reports'][0]
    assert rec['accession']==code
    tag=code+'_'+rec['assembly_info']['assembly_name']
    stem='/'.join([code[4:7],code[7:10],code[10:13],tag])
    file=tag+'_genomic.fna.gz'
    md5=next(l.split()[0] for l in get('outgroup-files','manifest-'+str(i)).read_text().splitlines() if l.endswith('/'+file))
    fetch(file,'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/'+stem+'/'+file,md5)
    with pysam.FastxFile(file) as fa,open('out'+str(i)+'.fa','w') as f:
        bases=0
        count=0
        for seq in fa:
            print('>'+seq.name,seq.sequence.upper(),sep='\n',file=f)
            bases+=len(seq.sequence)
            count+=1
    assert bases==int(rec['assembly_stats']['total_sequence_length'])
    report[code]=dict(organism=rec['organism']['organism_name'],isolate=rec['organism']['infraspecific_names']['isolate'],
                      length=bases,contigs=count,genome=sha('out'+str(i)+'.fa'))
item=json.loads(get('outgroup-records','stelzer').read_text())
assert item['doi']=='10.5281/zenodo.10912388'
for name in ['brachionus.v2_round_3.maker.fun.gff','brachionus.v2-round3.all.maker.proteins.fun.fasta']:
    row=next(r for r in item['files'] if r['key']==name)
    fetch(name,row['links']['self'],row['checksum'].split(':')[1])
gff=receipts[-2]['name']
faa=receipts[-1]['name']
proteins={r.id:str(r.seq).rstrip('*') for r in SeqIO.parse(faa,'fasta')}
# Different contig names are common. Require full translation for coordinate equivalence.
with pysam.FastxFile('out0.fa') as src:genome={r.name:r.sequence for r in src}
model=defaultdict(list)
examples=[]
with open(gff) as f:
    for line in f:
        if line.startswith('##FASTA'):break
        row=line.strip().split('\t')
        if len(row)!=9 or row[2]!='CDS':continue
        parent=re.search(r'(?:^|;)Parent=([^;]+)',row[-1])
        if not parent:continue
        for tx in parent[1].split(','):model[tx].append((row[0],int(row[3])-1,int(row[4]),row[6]))
counts=Counter()
for tx,parts in model.items():
    c,x,y,strand=parts[0]
    if len(examples)<2:examples.append([tx,c])
    if tx not in proteins:counts['missing_protein']+=1
    elif c not in genome:counts['different_contig_name']+=1
    else:
        dna=Seq(''.join(genome[c][a:b] for k,a,b,d in sorted(parts)))
        if strand=='-':dna=dna.reverse_complement()
        aa=str(dna[:len(dna)//3*3].translate()).rstrip('*')
        counts['same' if aa==proteins[tx] else 'different']+=1
report['author']=dict(doi=item['doi'],protein_count=len(proteins),models=len(model),checks=counts,
    examples=examples,accession_example=next(iter(genome)),first_protein=next(iter(proteins)))
report['receipts']=receipts
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
