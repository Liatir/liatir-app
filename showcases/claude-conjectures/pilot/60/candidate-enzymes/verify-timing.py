"""Rebuild both panel definitions and verify each timed search from the saved evidence."""
from pathlib import Path
import gzip
import json
import hashlib
from collections import Counter

def read(p):return json.loads(Path(p).read_text())
def data(p):
    header,*body=Path(p).read_text().splitlines()
    for line in body:yield dict(zip(header.split('\t'),line.split('\t'),strict=True))
def unpack(path):
    for entry in Path(path).read_text().split('>')[1:]:
        name,*body=entry.splitlines()
        yield name.split()[0],''.join(body)

report=read('trial.json')
answers=read('retrieved.json')
panel=report['panel']
table={r['protein']:r for r in data('../forming/panel.tsv')}
status={r['id']:r for r in data('../forming/availability.tsv')}
def first(state,n):
    return sorted(k for k,r in table.items() if status[r['id']]['state']==state)[:n]
selected=first('confident',100) if panel=='existing' else first('missing',50)+first('low',50)
assert selected==read('../forming/batches.json')[panel]
wanted={table[k]['id'] for k in selected}
seqs=list(unpack('queries.fa'))
expected={k:seq for path in ('../anonymous/set1.fa','../anonymous/set2.fa') for k,seq in unpack(path) if k in wanted}
assert len(seqs)==len(expected)==report['queries']==100 and dict(seqs)==expected
assert {table[k]['accession'] for k in selected}-{''}==set(answers)
states=[]
ids=set()
for k in selected:
    row=table[k]
    name=row['accession']
    if not name:
        states.append('unlinked')
        continue
    rec=answers[name]
    if not rec['valid']:
        assert rec.get('sha256')!=row['sha256']
        states.append('unusable')
        continue
    raw=gzip.open(name+'.pdb.gz','rb').read()
    assert len(raw)==rec['bytes'] and rec['http']==200
    assert hashlib.sha256(raw).hexdigest()==rec['sha256']==row['sha256']
    points=[float(l[60:66]) for l in raw.splitlines() if l.startswith(b'ATOM  ') and l[12:16]==b' CA ']
    avg=round(sum(points)/len(points),4)
    previous=status[row['id']]
    assert avg==float(previous['mean']) and len(points)==len(expected[row['id']])
    states.append('low' if avg<70 else 'confident')
    ids.add(previous['file'])
entries=[line.split('\t')[1].split('.')[0].split('_')[0] for line in Path('q.lookup').read_text().splitlines()]
assert set(entries)==ids and len(entries)==len(ids)
assert len(Path('t.lookup').read_text().splitlines())==21
assert len(answers)==report['requests'] and report['failed_requests']==len([k for k in answers if not answers[k]['valid']])
assert len(states)==100 and dict(Counter(states))==report['coverage']
assert report['requested_bytes']==sum(r.get('bytes',0) for r in answers.values())
assert report['shape']['steps']==read('steps.json')
assert report['shape']['raw_hits']==len(Path('raw.tsv').read_text().splitlines())
assert report['seconds']>=report['retrieval_seconds']+report['shape_seconds']+report['profile_seconds']
# Use links only. These estimates assume one distinct request per catalogue link.
ledger=Path('../audit-ledger/index.json')
assert hashlib.sha256(ledger.read_bytes()).hexdigest()=='1a45ed42f9bd6609f04e2b1f30a142774df033afc5bedf53fcf9415545c5e74d'
counts=read(ledger)['six_catalogues']
links=counts['linked']
assert counts['proteins']-links==counts['noLink']
report['projection']=dict(counts,unlinked_percent=round(100*counts['noLink']/counts['proteins'],3),
    hours_at_min_interval=round(links*1.05/3600,3),
    hours_at_trial_rate=round(links*report['retrieval_seconds']/len(answers)/3600,3),
    download_gb_at_trial_mean=round(links*report['requested_bytes']/len(answers)/1e9,3))
report['checked']=True
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
