"""Lock both forms and extract the original molecules for the control sites."""
from pathlib import Path
from collections import Counter
import json
import pysam
import ahocorasick
import subprocess as sp

sim=Path.cwd().name=='traps' or Path.cwd().name.startswith('power-')
rc=lambda s:s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def canon(s):return min(s,rc(s))
base=Path('../dna/work/single-animals')
if sim:
    items=json.loads(Path('targets.json').read_text())
else:
    known=json.loads(Path('../dna/work/known.json').read_text())
    assert known['pass'] and known['independent']
    ids={tuple(x) for h in known['hits'] for x in h['matches']}
    items=[]
    for i in range(1,9):
        sites=json.loads((base/f'sites-VAGA-a-{i}.json').read_text())['sites']
        for s in sites:
            if (s['contig'],s['pos'],s['end']) in ids and s['kind']=='candidate' and not s['reasons']: items.append(s)
    if not items or ids!={(s['contig'],s['pos'],s['end']) for s in items}: raise ValueError('missing legacy site')
    with open('select.bed','w') as bed:
        for s in items: print(s['contig'],max(0,s['pos']-20000),s['end']+20000,sep='\t',file=bed)
    sp.run(['samtools','view','-M','-h','-L','select.bed','-o','reads.sam',str(base/'VAGA-a.bam')],check=True)
    Path('targets.json').write_text(json.dumps(items)+'\n')
with pysam.FastxFile('test.fa' if sim else str(base/'VAGA.fa')) as f:
    genome={r.name:r.sequence.upper() for r in f}

locks=[]
trie=ahocorasick.Automaton()
for s in items:
    ref=genome[s['contig']]
    a,b=s['pos'],s['end']
    piece=ref[a:b] if s['type']=='D' else s['segment']
    if (s['type']=='I')!=(a==b) or not piece: raise ValueError('bad segment')
    while a and ref[a-1]==piece[-1]:
        a-=1
        b-=1
        piece=ref[a]+piece[:-1]
    left,right=ref[max(a-35,0):a],ref[b:b+35]
    locks.append(dict(a=a,b=b,left=left,right=right,piece=piece))
    for w in [left,right]:
        if w:
            for v in [w,rc(w)]:trie.add_word(v,canon(w))
occ=Counter()
if len(trie):
    trie.make_automaton()
    occ.update(w for ref in genome.values() for _,w in trie.iter(ref))
for pair in locks:
    pair['occurrences']=[occ[canon(pair[k])] for k in ('left','right')]
Path('anchors.json').write_text(json.dumps(locks)+'\n')
