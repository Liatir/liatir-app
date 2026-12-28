"""Recheck the earlier tardigrade result, the methods project and the locked animal roles."""
import csv
import gzip
import json
from pathlib import Path
from collections import Counter

decision=json.load(gzip.open('../published/decide.json.gz'))
if decision.get('synthetic'): raise ValueError('not the publication')
[animal]=[a for a in decision['animals'] if a['label']=='TARDI-b']
checked=[]
for s in animal['loci']:
    a,b=s['A'],s['B']
    n=a['n']+b['n']
    other=a['other']+b['other']
    used=min(a['n'],b['n'])>=8 and 4*other<=n
    rare=sum(row['with'] for row in [a,b] if 2*row['with']<row['n'])
    if max((k or 0) for k in s['linked'].values())>1: rare=0
    if used!=s['counts'] or rare!=s['found']: raise ValueError('tardigrade recount')
    if used: checked.append((s['kind'],rare))
result={'run':'ERR15611237','eligible':dict(Counter(k for k,_ in checked)),
        'positive':sum(r>0 for k,r in checked),'source':'single-animals/results/decide.json.gz'}
result['agree']=result['eligible']=={'control':212} and result['positive']==0
root=Path('../sources/animals-archive')
panels={}
for code in ['PRJEB41162','PRJEB40642','PRJEB36817','PRJEB77269','PRJEB73705']:
    rows=list(csv.DictReader(open(root/(code+'-1.txt')),delimiter='\t'))
    kinds=Counter((r['instrument_model'],r['library_strategy'],r['library_source']) for r in rows)
    panel=['|'.join(t)+':'+str(n) for t,n in sorted(kinds.items())]
    long=[r['run_accession'] for r in rows if r['library_strategy']=='WGS' and r['library_source']=='GENOMIC'
          and any(s.lower() in r['instrument_model'].lower() for s in ('sequel','pacbio','vega','revio','promethion','minion','gridion','rs ii'))]
    panels[code]={'records':len(rows),'kinds':panel,'long_wgs':long}
    if not rows: panels[code]['status']='empty ENA file report, check cross-references'
Path('index.json').write_text(json.dumps({'tardigrade':result,'panels':panels},indent=2)+'\n')
