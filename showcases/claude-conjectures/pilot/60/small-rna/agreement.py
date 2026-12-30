"""Unpooled rates, directional tests across matched sites and exact site overlap."""
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from math import comb
from scipy.stats import binom
from collections import defaultdict

def summarize(path,pairs):
    idx=read(path/'index.json')
    assert idx['verified'] and idx['lock']==sha(lock/'index.json')
    assert idx['table']==sha(path/'counts.tsv') and idx['counted']==sha(path/'totals.json')
    counts=read(path/'totals.json')
    hist={int(k):v for k,v in idx['qc']['retained'].items()}
    assert idx['placed']==sum(r['reads'] for group in counts.values() for r in group.values())
    support=set()
    for k,data in counts.items():
        for label,r in data.items():
            assert r['plus']+r['minus']==r['reads']
            if hit(r):support.add((k,label))
    rebuilt={(x['id'],x['region']):x for x in rows(path/'counts.tsv')}
    assert support=={key for key,v in rebuilt.items() if int(v['different'])>1 and int(v['reads'])>3}
    for record in rows(lock/'starts.tsv'):
        key=record['id'],record['region']
        assert int(rebuilt[key]['exposure'])==sum(int(record[str(m)])*v for m,v in hist.items())
    aggregates={}
    for g in ['candidate','control','mobile']:
        keys=[k for k in counts if group(k)==g]
        subsets={'all':keys}
        if g!='mobile':subsets['matched']=[x[g] for x in pairs]
        for kind,names in subsets.items():
            record={}
            for label in (['body'] if g=='mobile' else classes):
                merged={k:sum(counts[name][label][k] for name in names) for k in ['reads','plus','minus','different','exposure']}
                merged.update(rate=density(merged['reads'],merged['exposure']),sites=len(names),
                              supported=sum((name,label) in support for name in names))
                record[label]=merged
            aggregates[kind+'_'+g]=record
    tests=[]
    for label in classes[:3]:
        for against in ['control','adjacent']:
            signs=Counter()
            for pair in pairs:
                a=counts[pair['candidate']][label]
                b=counts[pair['control']][label] if against=='control' else counts[pair['candidate']]['adjacent']
                z=a['reads']*b['exposure']-b['reads']*a['exposure']
                signs['higher' if z>0 else 'lower' if z<0 else 'tie']+=1
            w,l=signs['higher'],signs['lower']
            n=w+l
            p=sum(comb(n,i) for i in range(w,n+1))/2**n
            adj=min(1.,12*p)
            a=aggregates['matched_candidate'][label]
            b=aggregates['matched_control'][label] if against=='control' else aggregates['matched_candidate']['adjacent']
            larger=a['reads']*b['exposure']>b['reads']*a['exposure']
            tests.append(dict(region=label,against=against,higher=w,lower=l,ties=signs['tie'],p=p,
                            adjusted=adj,aggregate_above=larger,passes=len(pairs)>=20 and adj<=.05 and larger))
    # Rebuild all inequalities from the flat export with exact rational arithmetic.
    from fractions import Fraction
    def rate(k,label):
        row=rebuilt[k,label]
        return Fraction(int(row['reads']),int(row['exposure']))
    for result in tests:
        lab=result['region']
        diffs=[rate(r['candidate'],lab)-(rate(r['candidate'],'adjacent') if result['against']=='adjacent'
                  else rate(r['control'],lab)) for r in pairs]
        n=sum(x!=0 for x in diffs)
        w=sum(x>0 for x in diffs)
        assert [w,n-w,len(pairs)-n]==[result[k] for k in ['higher','lower','ties']]
        probability=binom.sf(w-1,n,.5) if n else 1.
        assert abs(probability-result['p'])<1e-12
    return dict(**idx,aggregates=aggregates,tests=tests),support

if __name__=='__main__':
    check_lock()
    pairs=rows(lock/'pairs.tsv')
    first,x=summarize(Path('../c3-first'),pairs)
    second,y=summarize(Path('../c3-second'),pairs)
    same=sorted(x&y)
    assert same==sorted(t for t in x if t in y)
    paired={v for p in pairs for v in (p['candidate'],p['control'])}
    joint=[]
    for kind in ['candidate','control']:
        for name in classes:
            for tag in ['all','matched']:
                def relevant(items):
                    return sorted(k for k,region in items if group(k)==kind and region==name and (tag=='all' or k in paired))
                common=relevant(same)
                assert common==sorted(set(relevant(x)).intersection(relevant(y)))
                joint.append(dict(group=kind,region=name,scope=tag,first=len(relevant(x)),second=len(relevant(y)),both=len(common),ids=common))
    leads=[]
    same_adapter=first['qc']['adapter']==second['qc']['adapter']
    for label in classes[:3]:
        ok=[v['passes'] for file in (first,second) for v in file['tests'] if v['region']==label]
        assert len(ok)==4
        if same_adapter and all(ok) and any(k.startswith('candidate-') and k in paired and t==label for k,t in same):
            leads.append(label)
    save('index.json',dict(first=first,second=second,agreement=joint,adapter_agrees=same_adapter,
        leads=leads,verdict='unresolved',independent_samples_verified=False,verified=True))
