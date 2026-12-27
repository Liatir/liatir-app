"""Confirm exact inclusion by streaming each release separately and matching digests."""
from pathlib import Path
import json
import hashlib

def read(name):
    with open('../mapping/'+name+'-1.txt') as f:
        current=None
        for line in f:
            if line.startswith('>'):
                if current: yield current,hashlib.sha256(b''.join(seq).rstrip(b'*')).digest()
                current=line[1:].split()[0]
                seq=[]
            else: seq.append(line.strip().encode('ascii'))
        if current: yield current,hashlib.sha256(b''.join(seq).rstrip(b'*')).digest()

report=json.loads(Path('first.json').read_text())
controls=dict(read('controls'))
for v in report.values():
    matches={k:[] for k in controls}
    n=0
    for accession,code in read(v['proteome']):
        n+=1
        for k,d in controls.items():
            if code==d: matches[k].append(accession.split('|')[1])
    v['agree']=n==v['fasta'] and all(sorted(matches[q['id']])==sorted(q['exact']) for q in v['controls'].values())
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
