"""Read the remaining v6 controls serially at the tested rate. One Liatir run per batch."""
from pathlib import Path
from collections import Counter
import gzip
import hashlib
import json
import re
import shutil
import time
import urllib.request
import urllib.error
from http.client import HTTPException
import tarfile

sha=lambda b:hashlib.sha256(b).hexdigest()
original=Path('../access')
source=(original/'accessions.tsv').read_bytes()
assert sha(source)=='74a2635f3e98299d99263137513543f0e39ae96bf0ea0712bf736613b95ddbc4'
entries=dict(row.split('\t') for row in source.decode().splitlines())
assert len(entries)==61149
order=sorted(entries)
part=int(Path.cwd().name.split('-')[1])
lo=0 if part==0 else 128+(part-1)*1024
hi=128 if part==0 else min(len(entries),lo+1024)
assert 0<=lo<hi
if part:
    previous=json.loads(Path(f'../v6-{part-1:03}/index.json').read_text())
    if previous['end']!=lo or not previous['complete']: raise ValueError('incomplete earlier batch')
else:
    archive=original/'index.json'
    if sha(archive.read_bytes())!='714e537aeec7020029a2ce4078583b47562b800d71acc0ce5fec4f0e4456d19c': raise ValueError('prefix')
    saved=json.loads(archive.read_text())
    if saved['prefix']!=order[:128]:raise ValueError('prefix order')
    hashes={r['accession']:r['sha256'] for r in saved['records']}
codes=dict(zip('ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL SEC PYL UNK'.split(),
               'ARNDCQEGHILKMFPSTWYVUOX',strict=True))

def parse(acc,raw):
    if b'\nATOM  ' not in raw or not raw.rstrip().endswith(b'END'): return 'invalid',None,None,None
    rows=[r for r in raw.splitlines() if r.startswith(b'ATOM  ') and r[12:16]==b' CA ']
    if not rows:return 'empty',None,None,None
    seq=''.join(codes.get(r[17:20].decode(),'?') for r in rows)
    confidence=[float(r[60:66]) for r in rows]
    if not all(0<=v<=100 for v in confidence): return 'confidence',None,None,None
    found=sha(seq.encode())
    status='matched' if found==entries[acc] else 'different'
    return status,found,len(seq),round(sum(confidence)/len(confidence),4)

def recover_prefix():
    # The first attempt timed out before it could write the receipt. Only intact
    # responses from that immutable, off-host verified archive can be replayed.
    archive=Path('../interrupted.tar.gz')
    if part!=45 or not archive.is_symlink():return {}
    with archive.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!='31c2e2d5261d056bdd4d0b8a8fa99c6bdd56c512d2d971af531f399ae3eb6ae4':
            raise ValueError('interrupted archive fingerprint')
    prior={}
    with tarfile.open(archive,'r:gz') as f:
        run=json.load(f.extractfile('records/v6-045.run.json'))
        assert run['status']==1 and run['run']['id']=='8357ef94-ca91-49ac-973d-46a421a26722'
        if 'urlopen error timed out' not in run['error'] or 'HTTP Error' in run['error']:raise ValueError('not a timeout')
        for member in f:
            match=re.fullmatch(r'v6-045/pdb/([A-Z0-9]+)\.pdb\.gz',member.name)
            if not match:continue
            k=match[1]
            assert k not in prior
            prior[k]=f.extractfile(member).read()
    assert 0<len(prior)<hi-lo and sorted(prior)==order[lo:lo+len(prior)]
    return prior

prior=recover_prefix()
replayed=len(prior)
records=[]
started=time.monotonic()
stop=None
Path('pdb').mkdir()
for acc in order[lo:hi]:
    if not re.fullmatch('[A-Z0-9]+',acc): raise ValueError('accession')
    if shutil.disk_usage('.').free<3_000_000_000:
        stop='reserve'
        break
    t=time.monotonic()
    url='https://alphafold.ebi.ac.uk/files/AF-'+acc+'-F1-model_v6.pdb'
    raw=b''
    reused=acc in prior
    if reused:
        raw=gzip.decompress(prior.pop(acc))
        http=200
    elif not part:
        raw=gzip.decompress((original/(acc+'.pdb.gz')).read_bytes())
        assert sha(raw)==hashes[acc]
        http=200
    else:
        try:
            with urllib.request.urlopen(url,timeout=120) as response:
                raw=response.read()
                http=response.status
        except urllib.error.HTTPError as error:
            http=error.code
            if http not in (404,410): stop='HTTP '+str(http)+' '+error.headers.get('Retry-After','')
        except (OSError,HTTPException) as error:
            http=0
            stop=repr(error)
    if http==200:
        state,actual,length,confidence=parse(acc,raw)
        if state not in ('matched','different'): stop='unreadable file'
        path=Path('pdb',acc+'.pdb.gz')
        path.write_bytes(gzip.compress(raw,compresslevel=2,mtime=0))
    else:
        state='interrupted' if stop else 'unavailable'
        actual=length=confidence=None
    records.append(dict(accession=acc,http=http,state=state,sha256=sha(raw) if raw else None,
                        sequence=actual,length=length,mean=confidence))
    if stop: break
    if part and not reused: time.sleep(max(0,1.05-time.monotonic()+t))
Path('entries.json').write_text(json.dumps(records,indent=2)+'\n')
report=dict(replayed=replayed,batch=part,start=lo,end=lo+len(records),states=Counter(r['state'] for r in records),
            seconds=round(time.monotonic()-started,3),stop=stop,complete=not stop and lo+len(records)==hi,
            receipt=sha(Path('entries.json').read_bytes()))
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
