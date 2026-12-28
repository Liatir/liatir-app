"""Check ordinary version 6 access on a fixed prefix, never rank the proteins."""
import csv
from collections import defaultdict, Counter
import gzip
import hashlib
import json
from pathlib import Path
import subprocess as sp
import time
import urllib.request
import urllib.error
from Bio import SeqIO

root=Path('../fixed')
sha=lambda x: hashlib.sha256(x).hexdigest()
validated={}
manifest=json.loads((root/'catalogue.json').read_text())
refseq=json.loads((root/'refseq.json').read_text())
assert manifest['independent'] and refseq['recount']
sources=Path('../sources')
links={}
for name,info in manifest['releases'].items():
    up=info['uniprot']
    receipt=refseq['releases'][info['refseq']]
    file=Path(name+'.faa.gz')
    sp.run(['curl','-fsSL','--retry','2','--max-time','240','-o',str(file),receipt['url']],check=True)
    if sha(file.read_bytes())!=receipt['sha256']: raise ValueError('release drift')
    ledger=json.loads((sources/'panel-restore/requests.json').read_text())
    row=next(r for r in ledger if r['label']==up and r['status']==200)
    metadata=sources/'panel-restore'/row['file']
    assert sha(metadata.read_bytes())==row['sha256']
    entries={r['Entry']:bool(r['AlphaFoldDB']) for r in csv.DictReader(open(metadata),delimiter='\t',quoting=csv.QUOTE_NONE)}
    uni=defaultdict(list)
    for r in SeqIO.parse(sources/'mapping'/(up+'-1.txt'),'fasta'):
        uni[sha(bytes(r.seq).upper().rstrip(b'*'))].append(r.id.split('|')[1])
    table=Path(name+'.tsv')
    with gzip.open(file,'rt') as seqs,table.open('w') as f:
        print('protein','length','sha256','identical','linked',sep='\t',file=f)
        for r in sorted(SeqIO.parse(seqs,'fasta'),key=lambda x:x.id):
            digest=sha(bytes(r.seq).upper().rstrip(b'*'))
            full=sorted(uni[digest])
            ids=[u for u in full if entries[u]]
            for u in ids:
                if links.setdefault(u,digest)!=digest: raise ValueError('conflict')
            print(r.id,len(bytes(r.seq).rstrip(b'*')),digest,','.join(full),','.join(ids),sep='\t',file=f)
    validated[name]=sha(table.read_bytes())
    if validated[name]!=info['table_sha256']: raise ValueError('different panel '+name)
Path('accessions.tsv').write_text(''.join(f'{u}\t{links[u]}\n' for u in sorted(links)))
prefix=sorted(links)[:128]
states=Counter()
records=[]
start=time.monotonic()
for acc in prefix:
    path='https://alphafold.ebi.ac.uk/files/AF-'+acc+'-F1-model_v6.pdb'
    t=time.monotonic()
    try:
        with urllib.request.urlopen(path,timeout=35) as res:
            data=res.read()
            code=res.status
            retry=''
    except urllib.error.HTTPError as error:
        code=error.code
        data=b''
        retry=error.headers.get('Retry-After','')
    except OSError as error:
        code=0
        data=b''
        retry=str(error)
    states[code]+=1
    records.append(dict(accession=acc,code=code,retry=retry,size=len(data),sha256=sha(data) if data else None))
    if code==200:
        if b'\nATOM  ' not in data or not data.rstrip().endswith(b'END'):
            raise ValueError('unexpected model format')
        Path(acc+'.pdb.gz').write_bytes(gzip.compress(data,mtime=0))
    elif code not in (404,410): break
    time.sleep(max(0,1.05-time.monotonic()+t))
Path('index.json').write_text(json.dumps(dict(tables=validated,total=len(links),prefix=prefix,states=states,
    seconds=round(time.monotonic()-start,3),records=records),indent=2)+'\n')
