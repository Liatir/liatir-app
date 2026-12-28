"""Re-read raw coordinates using split fields instead of fixed columns."""
from pathlib import Path
from collections import Counter
from Bio.SeqUtils import seq1
import json
import gzip
import hashlib

sha=lambda b:hashlib.sha256(b).hexdigest()
entries=dict(r.split() for r in Path('../access/accessions.tsv').read_text().splitlines())
report=json.loads(Path('index.json').read_text())
records=json.loads(Path('entries.json').read_text())
assert sha(Path('entries.json').read_bytes())==report['receipt']
assert sorted(entries)[report['start']:report['end']]==[r['accession'] for r in records]
counts=Counter()
expected=set()
for r in records:
    name=r['accession']
    if r['http']!=200:
        counts['unavailable' if r['http'] in (404,410) else 'interrupted']+=1
        continue
    expected.add(name+'.pdb.gz')
    data=gzip.decompress(Path('pdb',name+'.pdb.gz').read_bytes())
    if sha(data)!=r['sha256']:raise ValueError('corrupt')
    atoms=[row.split() for row in data.decode().splitlines() if row.startswith('ATOM ') and row.split()[2]=='CA']
    seq=seq1(''.join(row[3] for row in atoms))
    digest=sha(seq.encode())
    counts['matched' if digest==entries[name] else 'different']+=1
    assert len(seq)==r['length'] and digest==r['sequence']
    mean=sum(float(row[-2]) for row in atoms)/len(atoms)
    assert abs(mean-r['mean'])<.000051
if counts!=report['states'] or expected!={p.name for p in Path('pdb').iterdir()}: raise ValueError('recount')
report['independent']=True
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
if report['complete']:Path('checked').touch()
