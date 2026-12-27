"""Look for alternate versions of the control genes. No cutter scores."""
from pathlib import Path
import json
import subprocess
import csv
import hashlib

def data(group,label):
    directory=Path('..',group)
    row=next(r for r in reversed(json.loads((directory/'requests.json').read_text())) if r['label']==label and r['status']==200)
    path=directory/row['file']
    if hashlib.sha256(path.read_bytes()).hexdigest()!=row['sha256']: raise ValueError(label)
    return path

def run(*cmd):
    return subprocess.check_output(cmd,text=True,timeout=300)

result={'version':run('blastp','-version').splitlines()[0]}
control=data('mapping','controls')
for prot,ids in [('UP000000600',['XP_001449211.1']),('UP000009168',['BAI68043.1','BAI68044.1'])]:
    ref=data('mapping',prot)
    versions={r['Entry']:r for r in csv.DictReader(open(data('versions',prot)),delimiter='\t',quoting=csv.QUOTE_NONE)}
    query=Path(prot+'.query')
    query.write_text(''.join('>'+entry for entry in control.read_text().split('>') if entry and entry.split()[0] in ids))
    run('makeblastdb','-in',str(ref),'-dbtype','prot','-out',prot)
    # Detect near matches even where the annotation uses another sequence or strain.
    fields='qseqid sseqid qlen slen length pident qcovs evalue bitscore'
    matches=run('blastp','-query',str(query),'-db',prot,'-num_threads','6','-max_hsps','1',
                '-evalue','0.00001','-outfmt','6 '+fields)
    Path(prot+'.tsv').write_text(fields.replace(' ','\t')+'\n'+matches)
    for ident in ids:
        hits=[]
        for line in matches.splitlines():
            r=dict(zip(fields.split(),line.split('\t'),strict=True))
            if r['qseqid']!=ident: continue
            entry=r['sseqid'].split('|')[1]
            hits.append([entry,r['slen'],r['pident'],r['qcovs'],versions[entry]['Gene Names'],versions[entry]['RefSeq']])
        result[ident]={'first':hits[:3], 'near':[r for r in hits if float(r[2])>=90 and float(r[3])>=80]}
Path('index.json').write_text(json.dumps(result,indent=2)+'\n')
