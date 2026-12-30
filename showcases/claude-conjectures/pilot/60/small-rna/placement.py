"""Enumerate target windows first. Keep fragments which lack a unique word apart."""
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from collections import defaultdict
import ahocorasick

def count():
    totals=Counter(s.strip() for s in open('inserts.txt'))
    qc=read('qc.json')
    assert sum(totals.values())==qc['status']['kept']
    tags=set((lock/'unique.txt').read_text().splitlines())
    sites=read(lock/'sequences.json')
    selected={}
    rejected=defaultdict(set)
    observations=[]
    for name,s in sites.items():
        kind=group(name)
        n=len(s) if kind=='mobile' else len(s)-200
        flags=''.join('1' if canon(s[i:i+25]) in tags else '0' for i in range(len(s)-24))
        for m in sizes:
            for label,starts in spans(kind,n,m):
                for i in starts:
                    w=s[i:i+m]
                    for strand,frag in [('+',w),('-',rc(w))]:
                        if frag not in totals:continue
                        if '1' not in flags[i:i+m-24] or w==rc(w):
                            rejected[frag].add(kind)
                            continue
                        assert frag not in selected
                        selected[frag]=(name,label,strand,totals[frag])
    assert not selected.keys()&rejected.keys()
    family={}
    for name,s in fasta('../assay/families.fa'):
        matches=set()
        for m in sizes:
            for i in range(len(s)-m+1):
                w=s[i:i+m]
                for f in (w,rc(w)):
                    if f in totals:matches.add(f)
        family[name]=sum(totals[k] for k in matches)
    multiple=Counter()
    if rejected:
        machine=ahocorasick.Automaton()
        for f in rejected:
            machine.add_word(f,canon(f))
            machine.add_word(rc(f),canon(f))
        machine.make_automaton()
        for _,s in reference():multiple.update(w for _,w in machine.iter(s))
    for f,groups in rejected.items():
        assert multiple[canon(f)]>=1
        for g in groups:
            key='multiple' if multiple[canon(f)]>1 else 'ambiguous'
            observations.append((g,key,totals[f]))
    reject={g:dict(Counter()) for g in ['candidate','control','mobile']}
    for g,k,num in observations:reject[g][k]=reject[g].get(k,0)+num
    assert sum(v[3] for v in selected.values())<=qc['status']['kept']
    save('placements.json',selected)
    save('background.json',dict(no_unique_vote=reject,family=family))
if __name__=='__main__':count()
