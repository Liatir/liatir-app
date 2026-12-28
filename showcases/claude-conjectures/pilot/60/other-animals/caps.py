"""CEW1 larval fragments: find capped termini and test their host anchors for internal joins."""
import ahocorasick
from collections import Counter,defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json
import pysam
import subprocess as sp

root=Path('../worm-files')
source=json.loads((root/('verified.json' if (root/'verified.json').exists() else 'index.json')).read_text())
files=[str(root/f) for f in source['SRR21641101']]
assert len(files)==2 and source['CEW1']['md5']=='0344a39a080a536d1e3209e21576f6e4'
rc=lambda s:s.translate(str.maketrans('ACGT','TGCA'))[::-1]
repeat='TTAGGC'*3
def cap_hosts(seq):
    # Orient every cap to the right, with the host immediately before it.
    for strand in [seq,rc(seq)]:
        p=strand.find(repeat)
        if p>=35 and set(strand[p-35:p])<=set('ACGT'): yield strand[p-35:p]

def extract(path):
    counts=Counter()
    n=0
    with pysam.FastxFile(path) as reads:
        for record in reads:
            seq=record.sequence
            n+=1
            if repeat in seq or 'GCCTAA'*3 in seq:
                counts.update(set(cap_hosts(seq)))
    return n,counts
with ProcessPoolExecutor(2) as pool: mates=list(pool.map(extract,files))
assert [m[0] for m in mates]==[101238803]*2
hosts=mates[0][1]+mates[1][1]
genome={}
with pysam.FastxFile(str(root/'CEW1.fa.gz')) as f:
    for s in f: genome[s.name]=s.sequence.upper()
def positions(patterns):
    index=ahocorasick.Automaton()
    for seq in patterns:
        index.add_word(seq,seq)
        index.add_word(rc(seq),rc(seq))
    index.make_automaton()
    places=defaultdict(list)
    for name,seq in genome.items():
        for end,w in index.iter(seq):
            places[w].append((name,end+1,1))
            places[rc(w)].append((name,len(seq)-end+34,-1))
    return places

mapping=positions(hosts)
maxima={}
all_caps=[]
for w,n in sorted(hosts.items()):
    if len(mapping[w])!=1: continue
    chrom,p,sign=mapping[w][0]
    distance=len(genome[chrom])-p
    row=[chrom,p,sign,distance,n,w]
    all_caps.append(row)
    if 100<=distance<=500000 and len(genome[chrom])>=1000000:
        side=(chrom,sign)
        if side not in maxima or n>maxima[side][4]: maxima[side]=row
with open('caps.tsv','w') as f:
    for row in all_caps: print(*row,sep='\t',file=f)
if not maxima: raise ValueError('no attributable terminal anchor')
peaks={r[5]:r for r in maxima.values()}
# Compare every read with the same host anchor, including ones without a cap.
# A direct join has an exact distal anchor at the same place after a deletion, without a gap.
words=sorted([w for s in peaks for w in (s,rc(s))])
Path('hosts.txt').write_text('\n'.join(words)+'\n')
def scan(path):
    found=Counter()
    # Only sequence lines selected by seqtk. No quality string contributes.
    with sp.Popen(['seqtk','seq','-A',path],stdout=sp.PIPE) as reads:
        with sp.Popen(['grep','-F','-f','hosts.txt'],stdin=reads.stdout,stdout=sp.PIPE,env={'LC_ALL':'C'}) as selected:
            for line in selected.stdout:
                if line.startswith(b'>'): continue
                seq=line.strip().decode()
                for s in (seq,rc(seq)):
                    for w in peaks:
                        pos=s.find(w)
                        if pos<0: continue
                        rest=s[pos+35:]
                        if len(rest)>=35: found[w,rest[:35]]+=1
        if selected.returncode not in (0,1): raise RuntimeError('filter')
    if reads.returncode: raise RuntimeError('seqtk')
    return found
with ProcessPoolExecutor(2) as pool: sides=list(pool.map(scan,files))
follow=sides[0]+sides[1]
distal=positions({r for _,r in follow if set(r)<=set('ACGT')})
support=[]
for w,(chrom,p,sign,dist,reads,_) in sorted(peaks.items()):
    oriented=genome[chrom] if sign>0 else rc(genome[chrom])
    assert oriented[p-35:p]==w and oriented.count(w)+oriented.count(rc(w))==1
    matches=[]
    for (host,other),n in follow.items():
        if host!=w or len(distal[other])!=1: continue
        target,q,direction=distal[other][0]
        if (target,direction)!=(chrom,sign): continue
        gap=q-35-p
        if 100<=gap<=10000 and not other.startswith(repeat): matches.append([gap,n])
    # Independent positional reconstruction by substring search in the forward-oriented reference.
    again=[]
    for (host,other),n in follow.items():
        if host!=w or repeat==other[:18] or 'N' in other: continue
        offset=oriented.find(other,p+100,p+10035)
        if offset<0: continue
        if sum(s.count(other)+s.count(rc(other)) for s in genome.values())!=1: continue
        again.append([offset-p,n])
    if sorted(matches)!=sorted(again): raise ValueError('different internal joins')
    support.append(dict(contig=chrom,side='right' if sign==1 else 'left',distance=dist,
                        capped_reads=reads,host=w,bridges=matches))
report={'stage':'SRR21641101','mate_reads':[n for n,_ in mates],'attributable_anchors':len(all_caps),
        'ends':support,'agreed':True,'all_ends':len(peaks)==12,'unexplained':[s for s in support if s['bridges']]}
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
