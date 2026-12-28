"""Independent parse of raw FASTA using htslib. Compare exact accession sets and archive counts."""
from pathlib import Path
import pysam
import json
import hashlib

report=json.loads(Path('membership.json').read_text())
with pysam.FastxFile('../sources/mapping/controls-1.txt') as reader:
    queries={q.name:hashlib.sha256(q.sequence.encode()).digest() for q in reader}
for release,row in report.items():
    exact={k:[] for k in row['controls']}
    count=0
    with pysam.FastxFile(release+'_protein.faa.gz') as reader:
        for record in reader:
            count+=1
            digest=hashlib.sha256(record.sequence.encode()).digest()
            for k in exact:
                if queries[k]==digest: exact[k].append(record.name)
    if count!=row['entries'] or any(sorted(v)!=row['controls'][k]['exact'] for k,v in exact.items()):
        raise ValueError('Recount disagreement '+release)
Path('index.json').write_text(json.dumps({'recount':True,'releases':report},indent=2)+'\n')
