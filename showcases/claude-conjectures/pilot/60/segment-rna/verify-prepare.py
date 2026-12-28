"""Independently verify splice eligibility, archive quarantine and specimen counts."""
import json
from pathlib import Path
import re
import csv
from collections import Counter
import subprocess as sp

report=json.loads(Path('index.json').read_text())
sam=sp.check_output(['samtools','view','-F','2308','transcripts.sam'],text=True)
ok=[]
for row in sam.splitlines():
    fields=row.split('\t')
    aligned=sum(int(n) for n in re.findall(r'(\d+)[MI=X]',fields[5]))
    if 'N' in fields[5] and int(fields[4])>=30 and aligned*10>=9*len(fields[9]):ok.append(fields[0])
assert sorted(ok)==sorted(name for name,v in report['placements'].items() if v['eligible'])
rows=list(csv.DictReader(open('roles.tsv'),delimiter='\t'))
assert len(rows)==155
names=lambda label:{x['run'] for x in rows if x['role']==label}
assert names('timing only')=={'SRR7962068','SRR27129953'}
assert names('short reserved')=={'SRR3185495','SRR3187155'}
by=Counter((r['project'],r['role']) for r in rows)
assert by=={(p,k):n for p,c in report['roles'].items() for k,n in c.items()}
pool={(r['project'],r['sample']) for r in rows if r['sample'] and r['role']=='check DNA identity'}
assert Counter(p for p,s in pool)==report['sample_ids']
assert sum(r['project']=='PRJNA1142504' for r in rows)==16
for r in rows:
    if r['role']=='check DNA identity':
        assert 'shared' not in r['flags'] and 'conflict' not in r['flags']
report['independent']=True
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
