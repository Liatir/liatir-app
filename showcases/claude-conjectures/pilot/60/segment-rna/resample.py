"""Conditional technical sensitivity, using only the two independently classified artificial panels."""
from pathlib import Path
import csv
import json
import random
from collections import Counter, defaultdict
import re
import hashlib

def load(p):return json.loads(Path(p).read_text())
results=load('../assay/index.json')
assert all(results[k] for k in ['independent','message_pass','short_pass'])
source=Path('../sources/review/rna.tsv')
roles={r['run']:r for r in csv.DictReader(open('../prepare/roles.tsv'),delimiter='\t')}
samples=defaultdict(set)
groups=defaultdict(list)
records=list(csv.DictReader(open(source),delimiter='\t'))
assert len(records)==len(roles)==155 and len(set(x['run'] for x in records))==155
with open('conditions.tsv','w') as f:
    print('project','run','sample','alias','submitted_title','collection','strain_field','condition_label','role',sep='\t',file=f)
    for x in records:
        name=x['run']
        role=roles[name]['role']
        project=x['project']
        attr=json.loads(x['attributes'] or '{}')
        alias=x['alias']
        condition=''
        if project=='PRJNA962496':
            m=re.fullmatch(r'(HydX|DesX|Fer)-([^-]+)-\d+',alias)
            if m:
                prefix,period=m.groups()
                # Retain exact time suffixes. Never use these as evidence of sample independence.
                condition=prefix+'-'+period
            else:
                r=re.fullmatch(r'(Ctl|HE|R)\d+_cDNA2?',alias)
                if r:condition=r[1]+' (submitted code)'
        if project=='PRJNA1142504':
            condition=alias.split(' ')[0]
            assert condition in ['flight','ground'] and attr['sample_alias']==alias
        if project=='PRJNA680543':
            condition=re.sub(r'\.rep\d+$','',x['sampleTitle'])
        if role=='check DNA identity':
            if not x['biosample']:raise ValueError(name)
            samples[project].add(x['biosample'])
            groups[project+' '+condition].append(x['biosample'])
        values=[project,name,x['biosample'],alias,x['sampleTitle'],attr.get('collection_date',''),attr.get('breed',''),condition,role]
        print(*(str(v).replace('\t',' ').replace('\n',' ') for v in values),sep='\t',file=f)
again=Counter()
for project,s in samples.items():
    separate={x['sample'] for x in roles.values() if x['role']=='check DNA identity' and x['project']==project}
    assert s==separate
    again[project]=len(separate)
# Resample fragment classifications after alignment, not expression from either timing library.
seed=600356
rng=random.Random(seed)
expected=dict(core='core',edge='edge',around='around',repeat='multiple',dna='unspliced',readthrough='readthrough')
expected.update({x:'known' for x in results['known']})
calibration={}
sizes=[1,2,4,8,16,32,64,128]
with open('draws.tsv','w') as f:
    print('label','depth','rep','correct','false','outcome',sep='\t',file=f)
    for group in ('ordinary','short'):
        for label,table in sorted(results[group].items()):
            if group=='short' and label not in ['Athena','Avmar1']:continue
            outcomes=sorted(Counter(table).elements())
            assert len(outcomes)==128
            goal=expected.get(label) if group=='ordinary' else label
            curve=[]
            false=[]
            for d in sizes:
                n=bad=0
                for rep in range(100):
                    draw=rng.choices(outcomes,k=d)
                    votes=draw.count(goal) if goal else 0
                    wrong=0 if label=='core' else draw.count('core')
                    n+=votes>=4
                    bad+=wrong>=4
                    print(label,d,rep,votes,wrong,','.join(draw),sep='\t',file=f)
                curve.append(n)
                false.append(bad)
            threshold=next((d for i,d in enumerate(sizes) if min(curve[i:])>=95),None)
            calibration[label]=dict(group=group,expected=goal,hits=curve,false_core=false,threshold=threshold)
checks=defaultdict(lambda:defaultdict(Counter))
for line in Path('draws.tsv').read_text().splitlines()[1:]:
    tag,d,i,match,false,observed=line.split('\t')
    votes=Counter(observed.split(','))
    assert sum(votes.values())==int(d)
    row=calibration[tag]
    assert votes[row['expected']]==int(match)
    stats=checks[tag][int(d)]
    stats['draws']+=1
    stats['correct']+=int(match)>3
    stats['false']+=votes['core']>3 and tag!='core'
for tag,by in checks.items():
    row=calibration[tag]
    assert all(v['draws']==100 and v['false']==0 for v in by.values())
    assert row['hits']==[by[d]['correct'] for d in sizes]
    assert row['threshold']==next((d for d in sizes if d>max([k for k in by if by[k]['correct']<95] or [0])),None)
report=dict(records=len(records),sample_upper_bounds=again,labels={k:len(set(v)) for k,v in sorted(groups.items())},
    verified_dna_matched_contrasts=0,eligible_complete_genes=load('../annotation/index.json')['summary']['candidate']['eligible'],
    known_short_preparations=2,seed=seed,replicates=100,sizes=sizes,artificial=calibration,independent=True,
    draws_digest=hashlib.sha256(Path('draws.tsv').read_bytes()).hexdigest())
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
