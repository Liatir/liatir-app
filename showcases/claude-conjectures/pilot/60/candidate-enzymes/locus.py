"""Resolve Ku80 and Tpb1 identities independently of cutter scores."""
from pathlib import Path
import json
import re
import hashlib
import zipfile
import xml.etree.ElementTree as ET
import subprocess as sp
import gzip

root=Path('../sources')
def checked(group,label):
    folder=root/group
    row=next(r for r in reversed(json.loads((folder/'requests.json').read_text())) if r['label']==label and r['status']==200)
    raw=(folder/row['file']).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=row['sha256']: raise ValueError(label)
    return raw.decode()

def fetch(url,md5,file):
    sp.run(['curl','-fsSL','--retry','3','--max-time','180',url,'-o',file],check=True)
    data=Path(file).read_bytes()
    if hashlib.md5(data).hexdigest()!=md5: raise ValueError(file)
    return {'url':url,'md5':md5,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)}

tet='GCF_000189635.1_JCVI-TTA1-2.2'
para='GCF_000165425.1_ASM16542v1'
report={}
for entry in (tet,para):
    row=json.loads(Path('../refseq/index.json').read_text())['releases'][entry]
    if hashlib.sha256(Path('../refseq/'+entry+'.faa').read_bytes()).digest()!=hashlib.sha256(
        gzip.decompress(Path('../refseq/'+entry+'_protein.faa.gz').read_bytes())).digest(): raise ValueError(entry)
    if hashlib.sha256(Path('../refseq/'+entry+'_protein.faa.gz').read_bytes()).hexdigest()!=row['sha256']: raise ValueError('release')
report['inputs']=[fetch('https://pmc-oa-opendata.s3.amazonaws.com/PMC7161955.1/pgen.1008723.s017.docx',
                         'a485f945b2e1582942f38cb680f14e3b','S1.docx')]
for name,md5 in [('cds_from_genomic.fna','65268dd46667da3dd8c4ac10a2868946'),('genomic.gff','88b79cc39f7da9cbce7b7741e3ee42b6')]:
    uri='https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/189/635/'+tet+'/'+tet+'_'+name+'.gz'
    report['inputs'].append(fetch(uri,md5,name+'.gz'))
    Path(name).write_bytes(gzip.decompress(Path(name+'.gz').read_bytes()))

# Query transcripts against the complete release, retaining non-unique and split mappings.
fields='qseqid sseqid qlen slen length pident qstart qend sstart send evalue bitscore'
def hits(program,query,target,extra):
    table=sp.check_output([program,'-query',query,'-subject',target,'-evalue','1e-10','-outfmt','6 '+fields,*extra],text=True)
    Path(query+'.hits').write_text(fields.replace(' ','\t')+'\n'+table)
    out={}
    for line in table.splitlines():
        d=dict(zip(fields.split(),line.split('\t'),strict=True))
        out.setdefault(d['qseqid'],[]).append(d)
    return {k:sorted(v,key=lambda e:-float(e['bitscore']))[:4] for k,v in out.items()}

queries=[]
for acc in ['AB544065','AB544066']:
    data=checked('identities',acc)
    seq=''.join(re.findall('[acgt]+',data.split('\nSQ   ')[-1].split('\n',1)[1].split('//')[0]))
    if len(seq)!=int(re.search(r'SQ   Sequence (\d+) BP',data)[1]): raise ValueError(acc)
    queries.append('>'+acc+'\n'+seq+'\n')
Path('transcripts.fa').write_text(''.join(queries))
report['transcripts']=hits('blastn','transcripts.fa','cds_from_genomic.fna',[])
report['loci']=[l.split('\t')[0:8]+[l.split('\t')[8].strip()] for l in open('genomic.gff')
                if '\tCDS\t' in l and ('XP_012654321.1' in l or 'XP_001030237.2' in l)]
# Only the primary paper's supplementary sequence labels and similarity summary enter the report.
ns='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
with zipfile.ZipFile('S1.docx') as z:
    body=ET.fromstring(z.read('word/document.xml'))
paragraphs=[''.join(t.text or '' for t in p.iter(ns+'t')) for p in body.iter(ns+'p')]
Path('supplement.txt').write_text('\n'.join(paragraphs))
labels=[]
sequences=[]
for p in paragraphs:
    s=re.sub(r'\s','',p).upper()
    if re.fullmatch('[ACGT]+',s):
        if not sequences or len(labels)>len(sequences): sequences.append('')
        sequences[-1]+=s
    elif p.strip() and 'KU80' in p.upper():
        if len(labels)>len(sequences): labels[-1]=p.strip()
        else: labels.append(p.strip())
report['paragraphs']=len(paragraphs)
report['lengths']=[len(v) for v in sequences]
report['labels']=[re.sub('[ACGTacgt]{12,}','…',l)[:100] for l in labels]
if sequences and max(map(len,sequences))>=1500:
    Path('ku.fa').write_text(''.join('>row'+str(i)+'\n'+seq+'\n' for i,seq in enumerate(sequences) if len(seq)>500))
    report['ku']=hits('blastx','ku.fa','../refseq/'+para+'.faa',['-query_gencode','6','-seg','no'])
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
