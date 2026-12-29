"""Gate a structural comparison on a complete serial ledger. Never use an annotated query name."""
from pathlib import Path
import hashlib
import csv
import gzip
import json
import re
import time
import urllib.request
import urllib.error
import http.client
from collections import Counter
import concurrent.futures
from Bio.SeqUtils import seq1

def read(p):return json.loads(Path(p).read_text())
def sha(data):return hashlib.sha256(data).hexdigest()
def digest(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(p,obj):Path(p).write_text(json.dumps(obj,indent=2)+'\n')
def rows(p):
    with open(p) as f:return list(csv.DictReader(f,delimiter='\t'))
def check(path,h):
    if digest(path)!=h:raise ValueError(path)

def group_records():
    check('../access/accessions.tsv','74a2635f3e98299d99263137513543f0e39ae96bf0ea0712bf736613b95ddbc4')
    order=dict(line.split() for line in Path('../access/accessions.tsv').read_text().splitlines())
    records={}
    ledger=[]
    for part in range(61):
        prefix=Path(f'../v6-{part:03}')
        entry=read(prefix/'index.json')
        if not (prefix/'checked').exists() or not (entry['complete'] and entry['independent']) or entry['stop']:
            raise ValueError('incomplete or interrupted group '+str(part))
        check(prefix/'entries.json',entry['receipt'])
        items=read(prefix/'entries.json')
        assert len(records)==entry['start'] and entry['batch']==part
        assert Counter(r['state'] for r in items)==entry['states']
        for r in items:
            k=r['accession']
            assert k not in records and r['http'] in (200,404,410)
            if r['state']=='matched':
                assert order[k]==r['sequence'] and (prefix/'pdb'/(k+'.pdb.gz')).is_file()
            records[k]=dict(batch=part,**r)
        assert len(records)==entry['end']
        run=read(Path('../records')/f'v6-{part:03}.run.json')
        assert run['status']==0 and run['run']['status']=='done'
        ledger.append(dict(run=run['run']['id'],plugin_ms=run['run']['steps'][0]['durationMs'],**entry))
    if list(records)!=sorted(order) or len(records)!=61149:raise ValueError('coverage')
    return records,ledger

def reference_files():
    check('../profiles/index.json','d8aca85dc743cd8d06f3dc82ffae54a3e3249cd9f68be5b4a3f2991cd3deb5d1')
    refs=read('../profiles/index.json')['references']
    assert len(refs)==21
    data={}
    for i,(acc,item) in enumerate(sorted(refs.items())):
        if not re.fullmatch('[A-Z0-9]+',acc):raise ValueError(acc)
        begin=time.monotonic()
        url='https://alphafold.ebi.ac.uk/files/AF-'+acc+'-F1-model_v6.pdb'
        r=data[acc]=dict(url=url,id=f'F{i:02}',family=item['family'],valid=False)
        try:
            with urllib.request.urlopen(url,timeout=45) as response:
                raw=response.read()
                r['status']=response.status
        except urllib.error.HTTPError as error:
            r['status']=error.code
            save('responses.json',data)
            if error.code not in (404,410):raise
        except (OSError,http.client.HTTPException) as error:
            r['status']=str(error)
            save('responses.json',data)
            raise
        else:
            assert raw.rstrip().endswith(b'END') and b'\nATOM  ' in raw
            atoms=[a for a in raw.splitlines() if a.startswith(b'ATOM  ') and a[12:16]==b' CA ']
            seq=seq1(''.join(a[17:20].decode() for a in atoms))
            assert seq==seq1(''.join(a.decode().split()[3] for a in raw.splitlines() if a.startswith(b'ATOM ') and a.split()[2]==b'CA'))
            r.update(sha256=sha(raw),length=len(seq),sequence=sha(seq.encode()),bytes=len(raw))
            r['valid']=r['sequence']==item['sha256'] and len(seq)==item['length']
            Path(acc+'.pdb.gz').write_bytes(gzip.compress(raw,mtime=0))
        save('responses.json',data)
        time.sleep(max(0,begin+1.05-time.monotonic()))
    return data

def prepare(job):
    token,source,sha256,length,out=job
    raw=gzip.decompress(Path(source).read_bytes())
    if sha(raw)!=sha256:raise ValueError('model changed')
    body=raw[raw.index(b'\nATOM  ')+1:]
    # Remove names and functional labels. Keep atom coordinates and confidence fields unchanged.
    if not body.rstrip().endswith(b'END'):raise ValueError('model tail')
    dest=Path(out)/(token+'.pdb')
    dest.write_bytes(body)
    return token,len(body),length,sha(body)

def freeze():
    check('../lock/index.json','293d04067687f0919ba3eccc99cb32ce118a600c3f089c886a53f2f7571ad301')
    check('../lock/model-map.tsv',read('../lock/index.json')['inputs']['model-map.tsv'])
    tab=rows('../lock/model-map.tsv')
    if len(tab)!=66638:raise ValueError('gene count')
    models,ledger=group_records()
    save('groups.json',ledger)
    refs=reference_files()
    Path('query').mkdir()
    Path('reference').mkdir()
    tasks={}
    family=Counter()
    for acc,r in refs.items():
        if not r['valid']:continue
        family[r['family']]+=1
        tasks[r['id']]=(r['id'],acc+'.pdb.gz',r['sha256'],r['length'],'reference')
    if set(family)!={'PF13843','PF18758','PF07592','PF02735'}:
        save('index.json',dict(passable=False,references=family,reason='missing family'))
        return
    states=Counter()
    buckets={'missing':[],'confident':[],'low':[]}
    with open('availability.tsv','w') as f,open('panel.tsv','w') as key:
        print('id','file','state','mean','length',sep='\t',file=f)
        print('id','protein','accession','source','sha256','state',sep='\t',file=key)
        for i,row in enumerate(sorted(tab,key=lambda r:r['protein'])):
            links=[a for a in row['models'].split(',') if a]
            good=[a for a in links if models[a]['state']=='matched']
            token=acc=path=hashcode=confidence=length=''
            if good:
                acc=min(good)
                r=models[acc]
                assert r['sequence']==row['sequence']
                confidence=r['mean']
                length=r['length']
                state='confident' if confidence>=70 else 'low'
                hashcode=r['sha256']
                token=f'Q{i:06}'
                path=f"../v6-{r['batch']:03}/pdb/{acc}.pdb.gz"
                tasks[token]=(token,path,hashcode,length,'query')
            else:
                state='missing' if not links else 'unusable'
            if state in buckets:buckets[state].append(row['protein'])
            print(row['id'],token,state,confidence,length,sep='\t',file=f)
            print(row['id'],row['protein'],acc,path,hashcode,state,sep='\t',file=key)
            states[row['id'][:2]+'-'+state]+=1
    # Keep whole-gene accessions as panel identities. Never select by the later rank.
    panels={'existing':buckets['confident'][:100],'mixed':buckets['missing'][:50]+buckets['low'][:50]}
    if set(panels['existing'])&set(panels['mixed']):raise ValueError('batch overlap')
    save('batches.json',panels)
    save('families.json',{r['id']:r['family'] for r in refs.values() if r['valid']})
    start=time.monotonic()
    size=0
    ledger_names=[]
    with concurrent.futures.ProcessPoolExecutor(12) as pool:
        for token,n,length,h in pool.map(prepare,tasks.values(),chunksize=48):
            size+=n
            ledger_names.append((token,n,length,h))
    with open('coordinates.tsv','w') as f:
        print('file','bytes','length','sha256',sep='\t',file=f)
        for row in ledger_names:print(*row,sep='\t',file=f)
    assert {q.stem for folder in ('query','reference') for q in Path(folder).glob('*.pdb')}==set(tasks)
    report=dict(groups=len(ledger),counts=states,files=Counter(r['state'] for r in models.values()),
        references=family,panel_counts={k:len(v) for k,v in panels.items()},passable=True,
        query_files=len(tasks)-sum(family.values()),bytes=size,unpack=round(time.monotonic()-start,3),
        receipts={s:digest(s) for s in ['coordinates.tsv','groups.json','availability.tsv','panel.tsv','batches.json','responses.json','families.json']})
    save('index.json',report)

freeze()
