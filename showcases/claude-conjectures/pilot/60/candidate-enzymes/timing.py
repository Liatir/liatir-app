"""Time only a prepublished 100-gene control panel after a verified cutter pass."""
from pathlib import Path
import runpy
import resource
import subprocess as sp
import shutil
import gzip
import json
import csv
import time
import urllib.request
import urllib.error
from http.client import HTTPException
from collections import Counter
import hashlib
from Bio import SeqIO
from Bio.SeqUtils import seq1

def read(p):return json.loads(Path(p).read_text())
def rows(p):
    with open(p) as f:return list(csv.DictReader(f,delimiter='\t'))
def save(p,obj):Path(p).write_text(json.dumps(obj,indent=2)+'\n')
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def space():return sum(p.stat().st_size for p in Path('.').rglob('*') if p.is_file())
assert digest('../reveal/index.json')=='97f52dedc1e0a28f6a21a3fa971f37b5a5ad2b1803e7fb66d7cdf3406e786630'
assert digest('../verify-grades/index.json')==read('../reveal/index.json')['checked']
assert digest('../domains/domains.hmm')=='415f9a421bbc972153539b65b3e51f42e43512785cf9951e4371e1da01eac691'
assert digest('../features/inputs.json')=='1780826e2c87cb1d65019387ce69946f6d6fcd1f6db452954e0183065a00309d'
if not (read('../reveal/index.json')['cutters_pass'] and read('../verify-grades/index.json')['checked']):raise ValueError('A2 stop')
root=Path('../forming')
assert digest(root/'index.json')=='4b12ac55ce1d062a44066c9d75b2e44362b3bc1e6bf6a9cacf027297abf81ede'
for k,h in read(root/'index.json')['receipts'].items():
    if digest(root/k)!=h:raise ValueError(k)
if digest(root/'batches.json')!='b159adea219b474b4515025341a04c4a9e3345372a372e682c4f4615ef2d4761':raise ValueError('unpublished selection')
started=time.monotonic()
which={'time-existing':'existing','time-mixed':'mixed'}[Path.cwd().name]
panels=read(root/'batches.json')
assert all(len(p)==len(set(p))==100 for p in panels.values()) and not set(panels['existing'])&set(panels['mixed'])
selected=panels[which]
panel={r['protein']:r for r in rows(root/'panel.tsv')}
availability={r['id']:r for r in rows(root/'availability.tsv')}
manifest={r['file']:r for r in rows(root/'coordinates.tsv')}
classes=Counter(panel[k]['state'] for k in selected)
assert classes==({'confident':100} if which=='existing' else {'missing':50,'low':50})
seq={}
targets={panel[k]['id'] for k in selected}
for path in ('../anonymous/set1.fa','../anonymous/set2.fa'):
    assert digest(path)==read('../features/inputs.json')[path]
    for r in SeqIO.parse(path,'fasta'):
        if r.id in targets:seq[r.id]=str(r.seq)
assert len(seq)==100
with open('queries.fa','w') as f:
    for k,r in seq.items():print('>'+k,r,sep='\n',file=f)
t0=time.monotonic()
with open('hmm.log','w') as log:
    sp.run(['hmmsearch','--cpu','4','--noali','--domtblout','domains.dom','-o','/dev/null',
        '../domains/domains.hmm','queries.fa'],stdout=log,stderr=sp.STDOUT,check=True)
if not Path('domains.dom').read_text().rstrip().endswith('# [ok]'): raise ValueError('profiles')
hmm=time.monotonic()-t0
Path('query').mkdir()
Path('reference').mkdir()
coords={}
for k,m in manifest.items():
    if not k.startswith('F'):continue
    dest=Path('reference',k+'.pdb')
    shutil.copyfile(root/dest,dest)
    assert digest(dest)==m['sha256']
    coords[k]=m
requests={}
t0=time.monotonic()
for k in selected:
    info=panel[k]
    name=info['accession']
    if not name:continue
    rec=requests.setdefault(name,{})
    if rec:continue
    last=time.monotonic()
    try:
        with urllib.request.urlopen('https://alphafold.ebi.ac.uk/files/AF-'+name+'-F1-model_v6.pdb',timeout=120) as f:
            data=f.read()
            rec['http']=f.status
    except urllib.error.HTTPError as error:
        rec.update(http=error.code,valid=False)
        save('retrieved.json',requests)
        if error.code not in (404,410):raise
    except (OSError,HTTPException) as error:
        rec.update(error=type(error).__name__,valid=False)
        save('retrieved.json',requests)
        raise
    else:
        rec.update(bytes=len(data),sha256=sha(data),valid=sha(data)==info['sha256'])
        if rec['valid']:Path(name+'.pdb.gz').write_bytes(gzip.compress(data,compresslevel=2,mtime=0))
    save('retrieved.json',requests)
    time.sleep(max(0,last+1.05-time.monotonic()))
retrieval=time.monotonic()-t0
coverage=Counter()
for k in selected:
    info=panel[k]
    gene=info['id']
    name=info['accession']
    if not name:coverage['unlinked']+=1
    elif not requests[name]['valid']:coverage['unusable']+=1
    else:
        data=gzip.decompress(Path(name+'.pdb.gz').read_bytes())
        calpha=[r.split() for r in data.decode().splitlines() if r.startswith('ATOM ') and r.split()[2]=='CA']
        assert seq1(''.join(r[3] for r in calpha))==seq[gene]
        mean=round(sum(float(r[-2]) for r in calpha)/len(calpha),4)
        category='confident' if mean>=70 else 'low'
        assert category==info['state']
        coverage[category]+=1
        token=availability[gene]['file']
        p=Path('query',token+'.pdb')
        p.write_bytes(data[data.index(b'\nATOM  ')+1:])
        assert digest(p)==manifest[token]['sha256']
        coords[token]=manifest[token]
assert sum(coverage.values())==100
before=space()
t0=time.monotonic()
if not list(Path('query').glob('*.pdb')):raise ValueError('no search coordinates')
comparison=runpy.run_path('shapes.py')['search'](Path('.'),coords,24)
duration=time.monotonic()-t0
end=space()
wall=time.monotonic()-started
report=dict(panel=which,proteins=len(selected),classes=classes,coverage=coverage,requests=len(requests),
    failed_requests=sum(not r['valid'] for r in requests.values()),retrieval_seconds=retrieval,
    profile_seconds=hmm,shape_seconds=duration,bytes_before_comparison=before,bytes_at_finish=end,
    requested_bytes=sum(v.get('bytes',0) for v in requests.values()),seconds=wall,
    max_child_kib=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,
    python_kib=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
    shape=comparison,queries=len(Path('queries.fa').read_text().split('>'))-1)
assert report['queries']==100
assert len(Path('q.lookup').read_text().splitlines())==coverage['confident']+coverage['low']
save('trial.json',report)
