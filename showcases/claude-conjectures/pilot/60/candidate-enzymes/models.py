"""Materialize the complete linked, exact-sequence control panel locally. No scores or target queries."""
from collections import Counter
import csv
from concurrent.futures import ThreadPoolExecutor
import gzip
import hashlib
from http.client import HTTPSConnection,HTTPException
import json
from pathlib import Path
import re
import threading
import time

root=Path('../catalogue')
manifest=json.loads((root/'index.json').read_text())
assert manifest['independent']
sha=lambda data:hashlib.sha256(data).hexdigest()
expected={}
for organism,row in manifest['releases'].items():
    table=root/(organism+'.tsv')
    assert sha(table.read_bytes())==row['table_sha256']
    ids=set()
    for r in csv.DictReader(open(table),delimiter='\t'):
        for acc in filter(None,r['linked'].split(',')):
            ids.add(acc)
            if expected.setdefault(acc,r['sha256'])!=r['sha256']: raise ValueError('conflicting sequence '+acc)
    if ids!=set((root/(organism+'.models')).read_text().splitlines()): raise ValueError('model inventory')
if not expected: raise ValueError('empty inventory')
# One version for every accession in the control sets. Record unavailable models as missing.
template='https://alphafold.ebi.ac.uk/files/AF-{}-F1-model_v6.pdb'
for acc in ('A0BLP5','W7XIA7','Q22BD4'):
    record=json.loads(Path('../sources/model-links',acc+'-1.txt').read_text())[0]
    if record['pdbUrl']!=template.format(acc) or record['latestVersion']!=6: raise ValueError('archive version')
conf=threading.local()
guard=threading.Lock()
next_request=0
def request(acc):
    global next_request
    path='/files/AF-'+acc+'-F1-model_v6.pdb'
    with guard:
        delay=next_request-time.monotonic()
        if delay>0: time.sleep(delay)
        next_request=time.monotonic()+.085
    if not getattr(conf,'conn',None): conf.conn=HTTPSConnection('alphafold.ebi.ac.uk',timeout=30)
    client=conf.conn
    client.request('GET',path,headers={'Accept-Encoding':'gzip','User-Agent':'Liatir/1.2.0 (published study 60 control structures)'})
    res=client.getresponse()
    content=res.read()
    if res.status==429:
        with guard:
            next_request=max(next_request,time.monotonic()+max(30,int(res.getheader('Retry-After','30'))))
    if res.status!=200: return str(res.status),None
    if res.getheader('Content-Encoding')=='gzip': content=gzip.decompress(content)
    return '200',content

def download(acc):
    if not re.fullmatch('[A-Z0-9]+',acc): raise ValueError('accession')
    attempts=[]
    for i in range(3):
        try:
            status,raw=request(acc)
            attempts.append(status)
            if status=='200':
                if b'\nATOM  ' not in raw or not raw.rstrip().endswith(b'END'):
                    attempts[-1]='invalid'
                else:
                    file=Path('pdb',acc+'.pdb.gz')
                    file.write_bytes(gzip.compress(raw,compresslevel=2,mtime=0))
                    return [acc,expected[acc],','.join(attempts),sha(raw),file.stat().st_size]
            elif status in ('404','410'): break
        except (OSError,ValueError,HTTPException,EOFError) as err:
            attempts.append(type(err).__name__)
            if getattr(conf,'conn',None): conf.conn.close()
            conf.conn=None
        if i<2: time.sleep(2**i)
    return [acc,expected[acc],','.join(attempts),'',0]

Path('pdb').mkdir()
wanted=sorted(expected)
counts=Counter()
with open('files.tsv','x',buffering=1) as log, ThreadPoolExecutor(12) as pool:
    print('accession','sequence','attempts','structure','stored_bytes',sep='\t',file=log)
    # Check the documented file format and service before requesting the remainder.
    for start,stop in [(0,24),(24,len(wanted))]:
        for row in pool.map(download,wanted[start:stop]):
            print(*row,sep='\t',file=log)
            counts['stored' if row[3] else row[2].split(',')[-1]]+=1
        if not counts['stored']: raise ValueError('model files unavailable or invalid')
Path('index.json').write_text(json.dumps({'requested':len(wanted),'url':template,'states':counts,
    'inventory_sha256':sha(Path('files.tsv').read_bytes())},indent=2)+'\n')
