"""Fetch only public control files fixed by accession and release. No discovery samples."""
import csv
import hashlib
import json
from pathlib import Path
import subprocess as sp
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
    if name=='CEW1':
        code='GCA_013425905.1_ASM1342590v1'
        url='https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/013/425/905/'+code+'/'+code+'_genomic.fna.gz'
        return download(name+'.fa.gz',url,'0344a39a080a536d1e3209e21576f6e4')
    species,form=name.split('-')
    entry=json.loads(Path('../pair-receipts.json').read_text())[species]['files'][int(form=='mac')]
    record=download(name+'.fa.gz',entry['url'],entry['md5'],entry['size'])
    if record['sha256']!=entry['sha256']: raise ValueError('different version '+name)
    return record

def fastq(run,workers=16,directory=Path('.')):
    if run not in ('ERR6548140','SRR15687574','ERR15934781','SRR21641101','SRR27483171','ERR15551148','ERR15611237'):
        raise ValueError('Not a locked control')
    if run=='SRR21641101':
        prefix='ftp.sra.ebi.ac.uk/vol1/fastq/SRR216/001/SRR21641101/SRR21641101_'
        r=dict(fastq_ftp=prefix+'1.fastq.gz;'+prefix+'2.fastq.gz',
               fastq_md5='b93ab30766c8f9e89b7a7cc404cc073a;c3c7a10452f736354fc0176207f117f2',fastq_bytes='7299131779;7659620523')
    else:
        _,data=saved('animals-archive',run)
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
