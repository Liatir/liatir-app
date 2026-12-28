"""Fetch only public control files fixed by accession and release. No discovery samples."""
import csv
import hashlib
import json
from pathlib import Path
import subprocess as sp
from urllib.parse import urljoin
from time import monotonic

root=Path('../sources')
def saved(group,label):
    d=root/group
    row=next(r for r in reversed(json.loads((d/'requests.json').read_text())) if r['label']==label and r['status']==200)
    contents=(d/row['file']).read_bytes()
    if hashlib.sha256(contents).hexdigest()!=row['sha256']: raise ValueError(label)
    return row['request']['url'],contents.decode()

def download(name,url,expected,size=None):
    if not url.startswith(('https://ftp.sra.ebi.ac.uk/','https://ftp.ncbi.nlm.nih.gov/')): raise ValueError(url)
    start=monotonic()
    path=Path(name)
    if path.exists(): raise FileExistsError(name)
    with open(name+'.log','w') as log:
        sp.run(['aria2c','-x','5','-s','5','-k','16M','-c','--summary-interval=0','--show-console-readout=false',
                '--auto-file-renaming=false','--max-tries=5','--retry-wait=6','--file-allocation=none','-o',name,url],
                timeout=5300,check=True,stdout=log,stderr=sp.STDOUT)
    md5=hashlib.md5()
    sha=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(2**22),b''):
            md5.update(chunk)
            sha.update(chunk)
    total=path.stat().st_size
    if md5.hexdigest()!=expected or (size and total!=int(size)): raise ValueError('Mismatch '+name)
    record=dict(url=url,size=total,md5=expected,sha256=sha.hexdigest(),seconds=round(monotonic()-start,3))
    Path(name+'.json').write_text(json.dumps(record,indent=2)+'\n')
    return record

def assembly(name,group,release):
    location,manifest=saved(group,release)
    matches=[r.split() for r in manifest.splitlines() if r.endswith('_genomic.fna.gz') and '_from_' not in r]
    [(md5,filename)]=matches
    return download(name+'.fa.gz',urljoin(location,filename),md5)

def fastq(run,workers=16,directory=Path('.')):
    if run not in ('ERR6548140','SRR15687574','ERR15934781','SRR21641101','SRR27483171','ERR15551148','ERR15611237'):
        raise ValueError('Not a locked control')
    _,data=saved('landmarks','worm-runs') if run=='SRR21641101' else saved('animals-archive',run)
    [r]=[r for r in csv.DictReader(data.splitlines(),delimiter='\t') if r['run_accession']==run]
    out={}
    for url,md,size in zip(*(r[k].split(';') for k in ['fastq_ftp','fastq_md5','fastq_bytes']),strict=True):
        name=url.split('/')[-1]
        if not name.startswith(run) or not name.endswith('.fastq.gz'): raise ValueError(name)
        import runpy
        transfer=runpy.run_path('ranges.py')['transfer']
        out[name]=transfer(directory/name,'https://'+url,md,size,workers)
        Path(name+'.json').write_text(json.dumps(out[name],indent=2)+'\n')
    return out
