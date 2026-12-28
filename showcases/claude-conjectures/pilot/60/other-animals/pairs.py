"""Lock exact internal deletions from paired assemblies before checking ciliate reads."""
import json
import re
import runpy
import subprocess as sp
from pathlib import Path
from collections import Counter
import ahocorasick
import pysam

fetch=runpy.run_path('archive.py')['assembly']
groups={
 'bleph':(('references','mic'),('references','mac')),
 'para':(('reference-pairs','GCA_980650655.1_ptetraurelia_mic_51_v1.3'),
         ('reference-pairs','GCA_980654785.1_ptetraurelia_mac_51_v2.0')),
 'tet':(('reference-pairs','GCA_016584475.1_JCVI_TeTherMIC_3'),
        ('alternatives','GCF_000189635.1_JCVI-TTA1-2.2'))}
rc=lambda s:s.translate(str.maketrans('ACGT','TGCA'))[::-1]
def fasta(name):
    with pysam.FastxFile(name+'.fa.gz') as f:
        return {r.name:r.sequence.upper() for r in f}

def count_by_strand(words,genome):
    table=ahocorasick.Automaton()
    for word in words:
        for seq in (word,rc(word)): table.add_word(seq,min(word,rc(word)))
    if not len(table): return Counter()
    table.make_automaton()
    return Counter(w for s in genome.values() for _,w in table.iter(s))

def candidates(name):
    # Align the intact reference to the short one. Insertions therefore consume MIC letters.
    with open(name+'.paf','w') as out, open(name+'.log','w') as log:
        sp.run(['minimap2','-cx','asm20','-t','5','--secondary=no',name+'-mac.fa.gz',name+'-mic.fa.gz'],
               check=True,stdout=out,stderr=log)
    mic=fasta(name+'-mic')
    mac=fasta(name+'-mac')
    initial=[]
    seen=set()
    with open(name+'.paf') as f:
        for line in f:
            a=line.rstrip().split('\t')
            if int(a[11])<30: continue
            qname,strand,tname=a[0],a[4],a[5]
            q=mic[qname]
            if strand=='-': q=rc(q)
            t=mac[tname]
            qi=int(a[2]) if strand=='+' else len(q)-int(a[3])
            ti=int(a[7])
            cigar=next(x[5:] for x in a[12:] if x.startswith('cg:Z:'))
            for n,op in re.findall(r'(\d+)([MID=X])',cigar):
                n=int(n)
                if op=='I' and 100<=n<=10000:
                    i,j=qi,ti
                    while i>0 and j>0 and q[i-1]==q[i+n-1]==t[j-1]: i-=1; j-=1
                    left,right=q[i-35:i],q[i+n:i+n+35]
                    piece=q[i:i+n]
                    short=left+right
                    key=(qname,strand,i,tname,j)
                    if len(short)==70 and short==t[j-35:j+35] and not re.search('[^ACGT]',short+piece) and key not in seen:
                        seen.add(key)
                        initial.append(dict(mic=qname,strand=strand,i=i,mac=tname,j=j,left=left,right=right,piece=piece))
                if op!='D': qi+=n
                if op!='I': ti+=n
    # Stable bounded control panel. Test uniqueness against every contig of both assemblies.
    subset=sorted(initial,key=lambda r:(r['mac'],r['j'],r['mic'],r['i']))[:2048]
    anchors={r[k] for r in subset for k in ['left','right']}
    a,b=[count_by_strand(anchors,g) for g in (mic,mac)]
    chosen=[]
    for r in subset:
        if all(a[w]==b[w]==1 for w in [min(s,rc(s)) for s in (r['left'],r['right'])]):
            if any(s['mac']==r['mac'] and abs(s['j']-r['j'])<20000 for s in chosen): continue
            chosen.append(r)
            if len(chosen)==32: break
    Path(name+'.json').write_text(json.dumps(chosen,indent=2)+'\n')
    return dict(raw=len(initial),checked=len(subset),locked=len(chosen))

report={}
for name,inputs in groups.items():
    files=[fetch(name+'-'+f,*s) for f,s in zip(('mic','mac'),inputs,strict=True)]
    report[name]={'files':files,**candidates(name)}
    Path('pairs.json').write_text(json.dumps(report,indent=2)+'\n')
