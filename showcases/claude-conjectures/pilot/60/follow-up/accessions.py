"""Blind admission check only. No ranks or target proteins."""
import json
import hashlib
from pathlib import Path
import csv
from collections import defaultdict

def response(group, label):
    path=Path('..',group)
    row=next(r for r in reversed(json.loads((path/'requests.json').read_text())) if r['label']==label and r['status']==200)
    f=path/row['file']
    if hashlib.sha256(f.read_bytes()).hexdigest()!=row['sha256']: raise ValueError(f)
    return f

def fasta(path):
    for record in path.read_text().split('>')[1:]:
        desc,*seq=record.splitlines()
        parts=desc.split()[0].split('|')
        yield parts[1] if len(parts)>1 else parts[0], ''.join(seq).rstrip('*')

queries=dict(fasta(response('mapping','controls')))
report={}
table=[]
for key,proteome,controls in [
    ('Paramecium','UP000000600',{'PiggyMac':'XP_001449211.1'}),
    ('Tetrahymena','UP000009168',{'Tpb1':'BAI68043.1','Tpb2':'BAI68044.1'})]:
    original=Path('../versions',proteome+'-1.txt')
    if response('versions',proteome)!=original: raise ValueError('check release')
    with original.open() as f:
        version = {r['Entry']:r for r in csv.DictReader(f,delimiter='\t',quoting=csv.QUOTE_NONE)}
    peptides=dict(fasta(response('mapping',proteome)))
    info = report[key] = dict(proteome=proteome,records=len(version),fasta=len(peptides),
        mismatch=len(version.keys()^peptides.keys()),controls={})
    for name,q in controls.items():
        wt=queries[q]
        exact=[a for a,s in peptides.items() if s==wt]
        # Similar lengths or names cannot prove a control is in the denominator.
        named=[a for a,r in version.items() if q in r['RefSeq'] or any(
            x in r['Gene Names']+' '+r['EMBL'] for x in {'PiggyMac':['GSPATT00016627001'],'Tpb1':['AB544065'],'Tpb2':['AB544066']}[name])]
        info['controls'][name]=dict(id=q,length=len(wt),sha256=hashlib.sha256(wt.encode()).hexdigest(),exact=exact,named=named)
        for a in sorted(set(exact+named)): table.append([name,q,a,version.get(a),a in exact])
    info['lengthMismatch']=sum(int(version[a]['Length'])!=len(peptides[a]) for a in peptides.keys() & version.keys())
Path('controls.json').write_text(json.dumps(table,indent=2))
Path('first.json').write_text(json.dumps(report,indent=2)+'\n')
