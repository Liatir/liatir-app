"""Catalogue coverage and a public, metadata-only source log."""
import csv
import json
import hashlib
from pathlib import Path
from collections import Counter

evidence=[]
summary={}
for path in sorted(Path('..').glob('*/requests.json')):
    for r in json.loads(path.read_text()):
        data=path.parent/r['file']
        if hashlib.sha256(data.read_bytes()).hexdigest()!=r['sha256']: raise ValueError(f'Corrupt response {data}')
        key=r['label']
        evidence.append([path.parent.name,key,r['attempt'],r['at'],r['request']['url'],r['status'],r.get('version',''),r['sha256']])
        if path.parent.name=='references' and key.startswith('UP') and r['status']==200:
            with data.open() as f:
                rows=list(csv.DictReader(f,delimiter='\t',quoting=csv.QUOTE_NONE))
            present={x['Entry'] for x in rows if x['AlphaFoldDB'].strip('; ')}
            with data.open() as f:
                header=next(f).rstrip('\n').split('\t')
                assert header==['Entry','Gene Names','AlphaFoldDB']
                seen=set()
                for line in f:
                    acc,genes,models=line.rstrip('\n').split('\t')
                    if acc in seen: raise ValueError(f'Duplicate {acc}')
                    seen.add(acc)
                    if bool(models.strip().strip(';'))!=(acc in present): raise ValueError(acc)
            summary[key]=dict(proteins=len(seen),linked=len(present),noLink=len(seen-present))
if len(summary)!=6: raise ValueError('Missing proteome')
summary['total']={k:sum(v[k] for v in summary.values()) for k in ['proteins','linked','noLink']}
with open('sources.tsv','x',newline='') as f:
    w=csv.writer(f,delimiter='\t',lineterminator='\n')
    w.writerow('group query attempt time url status release sha256'.split())
    w.writerows(evidence)
runs={}
for p in sorted(Path('..').glob('*.run.json')):
    if p.name=='coverage.run.json': continue
    r=json.loads(p.read_text())['run']
    runs[p.name.split('.')[0]]={k:r[k] for k in ['id','status']}
Path('runs.json').write_text(json.dumps(runs,indent=2)+'\n')
Path('index.json').write_text(json.dumps(summary,indent=2)+'\n')
