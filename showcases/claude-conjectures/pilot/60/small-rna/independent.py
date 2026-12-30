"""Match read patterns in the opposite direction and enumerate all their genomic placements."""
import ahocorasick
from Bio.Seq import reverse_complement
from collections import Counter,defaultdict
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from validate import region

def recount():
    sites=read(lock/'sequences.json')
    family=dict(fasta('../assay/families.fa'))
    candidates=set()
    for seq in list(sites.values())+list(family.values()):
        for s in (seq,reverse_complement(seq)):
            candidates.update(s[i:i+25] for i in range(len(s)-24))
    seen=Counter()
    hist=Counter()
    for row in open('checked.txt'):
        s=row.strip()
        hist[len(s)]+=1
        if s[:25] in candidates:seen[s]+=1
    del candidates
    assert {str(k):v for k,v in hist.items()}==read('qc.json')['retained']
    machine=ahocorasick.Automaton()
    for w in seen:machine.add_word(w,w)
    if not seen:raise ValueError('no potential matches even in decoys')
    machine.make_automaton()
    def scan(s):
        for i,k in machine.iter(s):yield i-len(k)+1,k,'+'
        for i,k in machine.iter(reverse_complement(s)):yield len(s)-1-i,k,'-'
    families={name:sum(seen[k] for k in {v for _,v,_ in scan(s)}) for name,s in family.items()}
    unique=set((lock/'unique.txt').read_text().splitlines())
    picked={}
    unclear=defaultdict(set)
    for k,s in sites.items():
        kind=k.partition('-')[0]
        for i,w,strand in scan(s):
            label='body' if kind=='mobile' else region(i,len(w),len(s)-200)
            if not label:continue
            if w==reverse_complement(w) or not any(min(u,reverse_complement(u)) in unique
                for u in (w[j:j+25] for j in range(len(w)-24))):
                unclear[w].add(kind)
            else:
                assert w not in picked
                picked[w]=[k,label,strand,seen[w]]
    assert picked==read('placements.json')
    places=Counter()
    for _,s in reference():
        for _,k,_ in scan(s):places[k]+=1
    assert all(places[k]==1 for k in picked)
    rejects={name:Counter() for name in ['candidate','control','mobile']}
    for fragment,groups in unclear.items():
        n=places[fragment]
        assert n>0
        if fragment==reverse_complement(fragment):n//=2
        for tag in groups:rejects[tag]['multiple' if n>=2 else 'ambiguous']+=seen[fragment]
    bg=read('background.json')
    assert rejects==bg['no_unique_vote'] and families==bg['family']
    result={}
    for k,win in read(lock/'windows.json').items():
        result[k]={label:dict(reads=0,different=0,plus=0,minus=0,exposure=exposure(nums,hist))
                   for label,nums in win.items()}
    for k,label,strand,votes in picked.values():
        obj=result[k][label]
        obj['reads']+=votes
        obj['different']+=1
        obj['plus' if strand=='+' else 'minus']+=votes
    output=[]
    for name,labels in result.items():
        for label,obj in labels.items():
            obj['rate']=density(obj['reads'],obj['exposure'])
            output.append(dict(id=name,region=label,**obj,support=int(hit(obj))))
    table('counts.tsv',list(output[0]),output)
    save('totals.json',result)
    save('index.json',dict(qc=read('qc.json'),lock=sha(lock/'index.json'),background=bg,
        counted=sha('totals.json'),table=sha('counts.tsv'),verified=True,
        placed=sum(t[-1] for t in picked.values()),distinct=len(picked)))
if __name__=='__main__':recount()
