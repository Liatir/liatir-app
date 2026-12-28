"""Acquire complete control annotations, background elements and relatives. No sequence scoring."""
import gzip
import json
import hashlib
import time
from pathlib import Path
import subprocess as sp
from Bio import SeqIO
from urllib.parse import urlencode

sources=Path('../sources')
receipts=[]
def digest(file,algorithm='sha256'):
    with file.open('rb') as src: return hashlib.file_digest(src,algorithm).hexdigest()
def saved(label):
    src=sources/'panel-design'
    row=next(r for r in json.loads((src/'requests.json').read_text()) if r['label']==label and r['status']==200)
    f=src/row['file']
    assert digest(f)==row['sha256']
    return json.loads(f.read_text())
def get(file,url,md5=None):
    if not url.startswith(('https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/', 'https://rest.uniprot.org/uniprotkb/stream?', 'https://www.dfam.org/api/families/')):
        raise ValueError(url)
    dest=Path(file)
    start=time.monotonic()
    with open('curl.log','a') as err:
        p=sp.run(['curl','-fsSL','--max-time','420','-o',file,url],stderr=err)
    row=dict(file=file,url=url,elapsed=round(time.monotonic()-start,2),exit=p.returncode)
    if p.returncode==0:
        row.update(sha256=digest(dest),size=dest.stat().st_size)
        if md5 and digest(dest,'md5')!=md5:raise ValueError('assembly checksums')
    receipts.append(row)
    Path('transfers.json').write_text(json.dumps(receipts,indent=2)+'\n')
    return dest if not p.returncode else None

def assembly():
    controls=json.loads(Path('../fixed/refseq.json').read_text())['releases']
    for name in ['GCF_000165425.1_ASM16542v1','GCF_000189635.1_JCVI-TTA1-2.2']:
        base=controls[name]['url'].rsplit('/',1)[0]+'/'
        manifest=get(name+'.md5',base+'md5checksums.txt')
        checks={line.split()[-1].removeprefix('./'):line.split()[0] for line in manifest.read_text().splitlines()}
        assert checks[name+'_protein.faa.gz']==controls[name]['md5']
        for suffix in ['_genomic.gff.gz','_genomic.fna.gz']:
            fn=name+suffix
            f=get(fn,base+fn,checks[fn])
            if not f:raise ValueError(fn)
        with gzip.open(name+'_genomic.gff.gz','rt') as gff:
            header=''.join(next(gff) for _ in range(10))
            if name.split('_',2)[0]+'_'+name.split('_',2)[1] not in header:raise ValueError(header[:350])
    return [r['file'] for r in receipts if r['file'].endswith('.gz')]

def relatives():
    results={}
    for acc in ['UP000683925','UP000688137','UP001701489','UP001701514']:
        meta=saved(acc)
        assert meta['id']==acc
        tax=meta['taxonomy']['taxonId']
        n=sum(c['proteinCount'] for c in meta['components'])
        url='https://rest.uniprot.org/uniprotkb/stream?'+urlencode(dict(query='proteome:'+acc,format='fasta',compressed='true'))
        path=get(acc+'.faa.gz',url)
        entry=dict(taxon=tax,assembly=meta['genomeAssembly']['assemblyId'],modified=meta['modified'],expected=n)
        results[acc]=entry
        if not path:continue
        with gzip.open(path,'rt') as f:
            names=[r.id.split('|')[1] for r in SeqIO.parse(f,'fasta') if (' OX='+str(tax)+' ') in r.description+' ' and len(r.seq)]
        with gzip.open(path,'rt') as f:
            check={s.split('|')[1] for s in f if s.startswith('>')}
        entry.update(received=len(names),unique=len(check),complete=(len(names)==len(check)==n and set(names)==check))
    return results

def elements():
    src=saved('dfam-piggy')
    assert len(src['results'])==src['total_count']==51
    found=[]
    missing=[]
    with open('elements.fa','w') as dest:
        for record in [saved('dfam-info')]+sorted(src['results'],key=lambda r:r['accession']):
            name=record['accession']
            token=name+'.'+str(record['version'])
            time.sleep(1)
            f=get(name+'.fa','https://www.dfam.org/api/families/'+name+'/sequence?format=fasta')
            if not f:
                missing.append(token)
                continue
            r=SeqIO.read(f,'fasta')
            if r.id!=token or len(r.seq)!=record['length']: raise ValueError(name)
            print('>'+token,str(r.seq).upper(),sep='\n',file=dest)
            found.append(token)
    return dict(present=found,missing=missing)

stage=Path.cwd().name
result={'assembly-files':assembly,'relative-files':relatives,'element-files':elements}[stage]()
Path('index.json').write_text(json.dumps(dict(stage=stage,result=result,transfers=receipts),indent=2)+'\n')
