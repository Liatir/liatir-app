"""Reconcile the transfer receipts and the restored control set without opening the answer key."""
from pathlib import Path
import csv
import json
import hashlib
from collections import Counter

def sha(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(path):return json.loads(Path(path).read_text())
def table(path):
    with open(path) as f:return list(csv.DictReader(f,delimiter='\t'))
def check(path,h):
    if sha(path)!=h:raise ValueError(path)
def save(p,r):Path(p).write_text(json.dumps(r,indent=2)+'\n')
check('../transfer-groups.tsv','eb4474cba5977442b242ea692e65870cd300f27e7fd92918bcf80e26fa94fa57')
check('../catalogue.json','26adafba22876b5bbceaa47adbe51e95988c8f0e8bd2ee3211f3933ec89c2591')
check('../access/accessions.tsv','74a2635f3e98299d99263137513543f0e39ae96bf0ea0712bf736613b95ddbc4')
check('../lock/model-map.tsv','825fa3dfca1ef06f53e1ad4bee5bb34e4b8dc0749eabd0c700d0ecff4bf1c5e6')
order=sorted(s.split()[0] for s in open('../access/accessions.tsv'))
archive={k:h for h,k in (l.split() for l in open('../previous.sha256'))}
groups=table('../transfer-groups.tsv')
assert len(groups)==len({r['liatir_run'] for r in groups})==61
arrived=[]
records={}
files=Counter()
wall=0
for i,r in enumerate(groups):
    name=f'v6-{i:03}'
    src=Path('..')/name
    tag='fixed-045' if i==45 else name
    assert r['group']==name[3:] and r['archive_sha256']==archive[tag+'.tar.gz']
    check(src/'entries.json',r['entries_sha256'])
    rows=load(src/'entries.json')
    assert len(arrived)==int(r['start_inclusive'])
    assert Counter(entry['state'] for entry in rows)==json.loads(r['states'])
    run=load('../records/'+name+'.run.json')['run']
    assert run['status']=='done' and run['id']==r['liatir_run'] and run['steps'][0]['durationMs']==int(r['plugin_ms'])
    wall+=int(r['plugin_ms'])
    for entry in rows:
        acc=entry['accession']
        arrived.append(acc)
        records[acc]=entry
        files[entry['state']]+=1
    assert len(arrived)==int(r['end_exclusive'])
assert arrived==order and len(records)==61149
verified=load('../forming/index.json')
assert verified['files']==files
for k,h in verified['receipts'].items():check('../forming/'+k,h)
gene_rows=table('../lock/model-map.tsv')
choices={r['id']:r for r in table('../forming/panel.tsv')}
blind={r['id']:r for r in table('../forming/availability.tsv')}
assert choices.keys()==blind.keys() and len(choices)==len(gene_rows)==66638
bucket=Counter()
used=set()
for r in gene_rows:
    g=r['id']
    alts=sorted(filter(None,r['models'].split(',')))
    valid=next((k for k in alts if records[k]['http']==200 and records[k]['sequence']==r['sequence']),None)
    assert choices[g]['accession']==(valid or '') and choices[g]['protein']==r['protein']
    if valid:
        used.add(valid)
        item=records[valid]
        assert int(blind[g]['length'])==item['length'] and choices[g]['sha256']==item['sha256']
        label='low' if item['mean']<70 else 'confident'
    else:label='unusable' if alts else 'missing'
    assert label==blind[g]['state']==choices[g]['state']
    bucket[g[:2]+'-'+label]+=1
assert bucket==verified['counts']
catalogue=load('../catalogue.json')
sums=Counter()
for prefix,row in catalogue.items():
    if prefix.startswith('UP'):
        assert row['proteins']==row['noLink']+row['linked']
        sums.update({k:row[k] for k in ('proteins','linked','noLink')})
assert sums==catalogue['total']
report=dict(control_groups=len(groups),restored=len(records),states=files,unique_selected=len(used),
    registered_genes=len(choices),coverage=bucket,complete_group_plugin_seconds=wall/1000,
    timing_scope='61 completed groups only, excludes initial access, transfer overhead and failed attempt',
    six_catalogues=sums,independent=True,source=sha('../forming/index.json'))
save('index.json',report)
