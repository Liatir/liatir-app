"""Rebuild sample masks and locus selection from each part of the unmodified Single animals run."""
from pathlib import Path
import json
from collections import defaultdict, Counter
import statistics
import math
import re
import hashlib

worm=Path.cwd().name=='elegans-review'
root=Path('../elegans' if worm else '../dna')
animal='ELEGANS-a' if worm else 'VAGA-a'
parts=4 if worm else 8
work=root/'work/single-animals'
records=root/('records' if worm else 'records/animals')
def load(stage):
    d=json.loads((work/f'{stage}-{animal}.json').read_text())
    if d.get('synthetic') or d.get('animal')!=animal: raise ValueError('unexpected animal or synthetic file')
    return d
def stage(name):
    data=json.loads((records/(name+'.run.json')).read_text())
    assert data['status']==0 and data['run']['status']=='done'
    return data['run']['id']
assembly,look,lock=[load(k) for k in ('assemble','look','lock')]
assert not worm or assembly['input']['md5']=='1f2705a789d5b8d2b56e721657b0113e'
counts=defaultdict(list)
for s in look['places']:counts[s['contig']].append(s)
median=statistics.median_high
typical=median([p['depth'] for p in look['places']])
assert typical==look['typical'] and typical>0
search={}
for c in assembly['long']:
    ps=counts[c['name']]
    if not ps:raise ValueError('missing places')
    if 2*sum(len(p['markers'])>=10 for p in ps)>=len(ps) and typical<=2*median([p['depth'] for p in ps])<=3*typical:
        search[c['name']]=c['length']
assert set(search)=={c['name'] for c in look['contigs'] if c['own']}
assert sum(search.values())==look['ownLength']==lock['searched']
tested=[p for p in look['places'] if p['contig'] in search and p['markers'] and p['third']]
third=sum(p['third']['found'] for p in tested)
assert abs(look['third']-third/max(1,len(tested)))<1e-10
sites=[]
for i in range(1,parts+1):
    record=json.loads((work/f'sites-{animal}-{i}.json').read_text())
    assert record['part']==f'{i}/{parts}' and not record.get('synthetic') and record['animal']==animal
    sites.extend(record['sites'])
def key(r):return r['kind'],r['contig'],r['pos'],r['end']
valid=sorted((r for r in sites if not r['reasons']),key=key)
groups=[]
for s in valid:
    if not groups or key(s)[:2]!=key(groups[-1][0])[:2] or s['pos']>20000+max(r['end'] for r in groups[-1]):groups.append([])
    groups[-1].append(s)
def priority(s):return -sum(t['n'] for t in s['tally'].values()),s['pos']
kept=[min(g,key=priority) for g in groups]
assert Counter(key(r) for r in kept)==Counter(key(r) for r in lock['sites'])
timing={}
for line in (Path('../elegans.log') if worm else records/'stages.log').read_text().splitlines():
    m=re.match(r'^\S+ (.+) exit 0 in (\d+) s$',line)
    if m:timing[m.group(1)]=dict(seconds=int(m.group(2)),run=stage(m.group(1)))
assert len(timing)==parts+4
size=assembly['total']
report=dict(animal=animal,genome=size,n50=assembly['n50'],assembled_bases=assembly['used'],searched=lock['searched'],
    fraction=lock['searched']/size,typical=typical,places=len(look['places']),two_copies=sum(bool(x['markers']) for x in look['places']),
    third_tested=len(tested),third=third,per_copy=look['perCopy'],candidates=sum(r['kind']=='candidate' for r in kept),
    controls=sum(r['kind']=='control' for r in kept),independent=True,timing=timing,
    lock_sha256=hashlib.sha256((work/f'lock-{animal}.json').read_bytes()).hexdigest())
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
