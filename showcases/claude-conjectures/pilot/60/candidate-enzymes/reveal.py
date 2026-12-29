"""Reveal only the two control panels once a second implementation has agreed on every rank."""
import csv
import json
from pathlib import Path
import hashlib
from collections import Counter,defaultdict

def sha(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(path):return json.loads(Path(path).read_text())
def rows(path):
    with open(path) as f:yield from csv.DictReader(f,delimiter='\t')
def checked(path,h):
    if sha(path)!=h:raise ValueError(path)
def write(path,rows):
    with open(path,'w') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter='\t',lineterminator='\n')
        out.writeheader()
        out.writerows(rows)

review=load('../verify-grades/index.json')
assert review['checked'] and review['genes']==66638 and review['scores']==133276 and review['components']==266552
checked('../grading/index.json',review['source'])
for name,h in load('../grading/index.json')['outputs'].items():checked('../grading/'+name,h)
checked('../lock/index.json','293d04067687f0919ba3eccc99cb32ce118a600c3f089c886a53f2f7571ad301')
checked('../features/index.json','d2f9aa7cbf1699a4022b3783ef59359e9e3e65efe3ba3e6c9da411b0556b8bfa')
doc=load('../lock/index.json')
for k in ('model-map.tsv','secondary.tsv','input.tsv'):checked('../lock/'+k,doc['inputs'][k])
for k in ('panel.tsv','availability.tsv','batches.json','groups.json','responses.json'):
    checked('../forming/'+k,load('../forming/index.json')['receipts'][k])
table={r['id']:r for r in rows('../grading/anonymous.tsv')}
links={r['id']:r for r in rows('../forming/panel.tsv')}
genes={r['id']:r for r in rows('../lock/model-map.tsv')}
coordinates={r['id']:r for r in rows('../lock/input.tsv')}
assert table.keys()==genes.keys()==links.keys()==coordinates.keys()
for gene,r in links.items():assert r['protein']==genes[gene]['protein'] and r['state']==table[gene]['model']
primary={r['name']:k for k,r in doc['heldout'].items()}
controls=defaultdict(list)
for row in rows('../lock/secondary.tsv'):
    g=row['anonymous']
    assert row['accession']==genes[g]['protein']
    controls[g].append(row['label'])
for label,records in load('../features/index.json')['supplementary'].items():
    for acc,g,_,_,n in records:
        assert genes[g]['protein']==acc and int(coordinates[g]['length'])==n
        controls[g].append(label+'-supplement')
for k in primary:assert k not in controls
details=defaultdict(dict)
for r in rows('../grading/components.tsv'):
    detail='/'.join(r[key] for key in ('domain','complete','shape','relatives','mobile'))
    details[r['id']][r['family']]=detail
features={r['id']:r for r in rows('../mobile-map/overlap.tsv')}
conserved=defaultdict(list)
for i in range(4):
    name='../relative-'+str(i)+'/'
    for r in rows(name+'pairs.tsv'):conserved[r['id']].append(r['relative'])
def describe(g):
    r=table[g]
    return dict(organism='Paramecium' if g[1]=='1' else 'Tetrahymena',
        protein=genes[g]['protein'],control=primary.get(g,'') or ','.join(controls.get(g,[])) or 'other',
        length=coordinates[g]['length'],partial=coordinates[g]['partial'],accession=links[g]['accession'],
        **r,**details[g],reciprocal=','.join(conserved[g]) or 'none',
        inside=features[g]['inside'],cds=features[g]['cds'])
def best(g,task):
    return int(table[g][task])>0 and int(table[g][task+'_rank'])<=5
verdict={}
for g,k in primary.items():
    role='repair' if k=='Ku80c' else 'cutter'
    assert genes[g]['protein']==doc['heldout'][k]['release']
    verdict[k]=dict(role=role,in_first_five=best(g,role),**describe(g))
passed=all(verdict[k]['in_first_five'] for k in ('PiggyMac','Tpb1','Tpb2'))
# Verify the pass independently by counting all positive scores at least as large as the control.
for key,entry in verdict.items():
    role=entry['role']
    score=int(entry[role])
    peers=[int(r[role]) for g,r in table.items() if g[:2]==entry['id'][:2]]
    same_or_higher=len([v for v in peers if v>=score])
    assert entry['in_first_five']==(score>0 and same_or_higher<=5)
    assert same_or_higher==int(entry[role+'_rank'])
    entry.update(denominator=len(peers),tied=peers.count(score))
write('checks.tsv',[describe(g) for g in sorted(set(controls)|set(primary))])
competing=sorted((g for g in table if max(int(table[g][k]) for k in ('cutter','repair'))>0),
                 key=lambda g:(g[1],int(table[g]['cutter_rank']),int(table[g]['repair_rank']),g))
if competing:write('positive.tsv',[describe(g) for g in competing])
groups=defaultdict(Counter)
others=defaultdict(list)
for g,r in table.items():
    for cat in ['cutter','repair']:
        label=g[:2]+'-'+cat
        groups[label][r[cat]]+=1
        if best(g,cat) and primary.get(g,'') not in (('Ku80c',) if cat=='repair' else ('PiggyMac','Tpb1','Tpb2')):
            others[label].append(genes[g]['protein'])
    for cat in controls.get(g,[]):
        groups[cat]['total']+=1
        for role in ['cutter','repair']:
            groups[cat][role+'_positive']+=int(r[role])>0
            groups[cat][role+'_first_five']+=best(g,role)
result=dict(recount=True,heldout=verdict,cutters_pass=passed,other_first_five=others,
            distribution=groups,positive_rows=len(competing),auxiliary=load('../grading/outgroups.json'),
            model_coverage=load('../forming/index.json')['counts'],checked=sha('../verify-grades/index.json'),
            outputs={k:sha(k) for k in ['checks.tsv']+(['positive.tsv'] if competing else [])})
Path('index.json').write_text(json.dumps(result,indent=2)+'\n')
