"""Versioned reference materials only, before building any search profile or ranking."""
from pathlib import Path
import gzip
import re
import hashlib
import subprocess as sp
import json
import tarfile
import os
from Bio import AlignIO

root=Path('../sources')
def saved(group,label):
    d=root/group
    row=next(r for r in json.loads((d/'requests.json').read_text()) if r['label']==label and r['status']==200)
    f=d/row['file']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==row['sha256']
    return f.read_text()
receipts=[]
def fetch(name,url,digest,algorithm):
    path=Path(name)
    if not url.startswith(('https://ftp.ebi.ac.uk/','https://github.com/steineggerlab/foldseek/releases/download/11-b853a93/')):
        raise ValueError(url)
    with open(name+'.log','w') as log:
        sp.run(['curl','-fsSL','--max-time','870','--retry','2',url,'-o',name],stderr=log,check=True)
    with path.open('rb') as f:assert hashlib.file_digest(f,algorithm).hexdigest()==digest
    with path.open('rb') as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
    receipts.append(dict(url=url,bytes=path.stat().st_size,sha256=sha))
    return path

fold=json.loads(saved('reference-lock','foldseek-check'))
assert fold['tag_name']=='11-b853a93'
[program]=[r for r in fold['assets'] if r['name']=='foldseek-linux-avx2.tar.gz']
assert program['digest']=='sha256:322a33e62ac13b63b5f467b825c3c295b129deb4e0f0a445122478fee07859cf'
binfile=fetch('foldseek.tar.gz',program['browser_download_url'],program['digest'][7:],'sha256')
with tarfile.open(binfile) as archive:
    member=archive.getmember('foldseek/bin/foldseek')
    if not member.isfile(): raise ValueError('release member')
    Path('foldseek').write_bytes(archive.extractfile(member).read())
os.chmod('foldseek',0o700)
version=sp.check_output(['./foldseek','version'],text=True).strip()
md5='256d5a61c2c15d2c31829cc2e04d2824'
if md5+'  Pfam-A.seed.gz' not in saved('reference-lock','pfam-md5'):raise ValueError('seed digest')
original=fetch('Pfam-A.seed.gz','https://ftp.ebi.ac.uk/pub/databases/Pfam/releases/Pfam39.0/Pfam-A.seed.gz',md5,'md5')
want=set(['PF13843','PF18758','PF07592','PF02735','PF03730','PF03731'])
metadata={}
entries=[]
with gzip.open(original,'rt',encoding='latin-1') as f:
    block=[]
    for line in f:
        block.append(line)
        if line.strip()!='//':continue
        acc=next(x.split()[-1] for x in block if x.startswith('#=GF AC'))
        code=acc.split('.')[0]
        if code in want:
            dest=Path(code+'.sto')
            dest.write_text(''.join(block))
            rows=[x.split() for x in block if x.strip() and not x.startswith(('#','//'))]
            alignment=AlignIO.read(dest,'stockholm')
            names={x.split('/')[0] for x,seq in rows}
            aliases={x.split()[1].split('/')[0]:x.split()[3].split('.')[0] for x in block if x.startswith('#=GS') and x.split()[2]=='AC'}
            assert len(alignment)==len(rows)
            metadata[code]=dict(version=acc,sequences=len(rows),identities=len(names),accessions=len(aliases),
                missing=sorted(names-set(aliases))[:3],sha256=hashlib.sha256(dest.read_bytes()).hexdigest())
            entries.extend([code,k,aliases.get(k,'')] for k in sorted(names))
        block=[]
if set(metadata)!=want:raise ValueError('missing profile')
with open('seed-ids.tsv','w') as f:
    print('family','entry','accession',sep='\t',file=f)
    for row in entries:print(*row,sep='\t',file=f)
report=dict(release='Pfam39.0',foldseek=version,inputs=receipts,families=metadata)
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
