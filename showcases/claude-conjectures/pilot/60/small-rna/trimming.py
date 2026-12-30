"""Blind adapter selection, two independent FASTQ paths and technical checks."""
import gzip
import subprocess as sp
from collections import Counter,defaultdict
import sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def infer(iterator):
    freq=Counter()
    for seq in iterator:
        freq.update(seq[i:i+12] for i in range(16,38))
    options={x for x,v in freq.items() if v>=4000 and not set(x)-set('ACGT')}
    return options,freq

def adapter(path):
    def head():
        with pysam.FastxFile(path) as f:
            for i,r in enumerate(f):
                if i>=200000:break
                yield r.sequence
    options,freq=infer(head())
    pre=defaultdict(Counter)
    post=defaultdict(Counter)
    for s in head():
        for i in range(16,38):
            w=s[i:i+12]
            if w in options:
                pre[w][s[i-1]]+=1
                post[w][s[i+12]]+=1
    choices=sorted((-freq[w],w) for w in options if
        5*max(pre[w].values())<=4*freq[w] and 5*max(post[w].values())>=4*freq[w])
    save('adapter.json',choices)
    if not choices:raise ValueError('unsupported adapter')
    return choices[0][1]

def cut(seq,quality,primer):
    start=seq.find(primer,16)
    if start==-1:return 'absent',0
    if seq.find(primer,start+1)!=-1:return 'multiple',0
    if start not in sizes:return 'length',start
    if min(quality[:start])<'5' or set(seq[:start])-set('ACGT'):return 'quality',start
    return 'kept',start

def primary(path,primer,n):
    length=Counter()
    status=Counter()
    hist=Counter()
    digest=hashlib.sha256()
    with pysam.FastxFile(path) as f,open('inserts.txt','wb') as out:
        for record in f:
            seq=record.sequence
            assert len(seq)==len(record.quality)==50
            tag,m=cut(seq,record.quality,primer)
            status[tag]+=1
            if m:length[m]+=1
            if tag=='kept':
                line=(seq[:m]+'\n').encode()
                digest.update(line)
                out.write(line)
                hist[m]+=1
    assert sum(status.values())==n
    return dict(status=status,trimmed_lengths=length,retained=hist,inserts=digest.hexdigest())

def recount(path,primer):
    by_length=Counter()
    trimmed=Counter()
    rejected=Counter()
    totals=hashlib.sha256()
    pre=defaultdict(Counter)
    post=defaultdict(Counter)
    with gzip.open(path,'rb') as raw:
        sample=[]
        for _ in range(200000):
            raw.readline()
            sample.append(raw.readline().rstrip())
            raw.readline()
            raw.readline()
    counts=Counter(s[i:i+12] for s in sample for i in range(16,38))
    for key,count in counts.most_common():
        if count<4000:break
        if key.strip(b'ACGT'):continue
        for seq in sample:
            i=seq.find(key,16,49)
            while i!=-1:
                pre[key][seq[i-1]]+=1
                post[key][seq[i+12]]+=1
                i=seq.find(key,i+1,49)
    candidates=[k for k in pre if pre[k].most_common(1)[0][1]/counts[k]<=.8 and
                post[k].most_common(1)[0][1]/counts[k]>=.8]
    assert min(candidates,key=lambda k:(-counts[k],k)).decode()==primer
    token=primer.encode()
    with gzip.open(path,'rb') as raw,open('checked.txt','wb') as out:
        for name in raw:
            seq=raw.readline().rstrip()
            assert name.startswith(b'@') and raw.readline().startswith(b'+')
            qual=raw.readline().rstrip()
            assert len(seq)==len(qual)==50
            left,found,right=seq[16:].partition(token)
            if not found:rejected['absent']+=1
            elif token in token[1:]+right:rejected['multiple']+=1
            else:
                fragment=seq[:16]+left
                m=len(fragment)
                trimmed[m]+=1
                if m<25 or m>32:rejected['length']+=1
                elif fragment.strip(b'ACGT') or min(qual[:m])<53:rejected['quality']+=1
                else:
                    rejected['kept']+=1
                    by_length[m]+=1
                    totals.update(fragment+b'\n')
                    out.write(fragment+b'\n')
    return dict(status=rejected,trimmed_lengths=trimmed,retained=by_length,inserts=totals.hexdigest())

def test():
    primer='TGGAATTCTCGG'
    for m in [24,25,32,33]:
        seq='A'*m+primer+'C'*(38-m)
        assert cut(seq,'I'*50,primer)==('kept' if m in sizes else 'length',m)
    assert cut('A'*50,'I'*50,primer)==('absent',0)
    assert cut('G'*26+primer*2,'I'*50,primer)==('multiple',0)
    assert cut('G'*26+primer+'A'*12,'!'+49*'I',primer)==('quality',26)

if __name__=='__main__':
    test()
    check_lock()
    assert read('../c3-dry/index.json')['checked'] and read('../c3-dry/index.json')['lock']==sha(lock/'index.json')
    stage=Path.cwd().name
    [r]=[x for x in rows('../inputs.tsv') if x['stage']==stage]
    assert sha('../inputs.tsv')==read(lock/'index.json')['inputs']
    path=r['run']+'.fastq.gz'
    sp.run(['curl','-fsSL','--retry','2','--max-time','600','--proto','=https','--proto-redir','=https',
            '--output',path,r['url']],check=True)
    assert Path(path).stat().st_size==int(r['bytes']) and sha(path,'md5')==r['md5']
    r['sha256']=sha(path)
    save('download.json',r)
    primer=adapter(path)
    a=primary(path,primer,int(r['reads']))
    b=recount(path,primer)
    assert a==b and a['inserts']==sha('inserts.txt')==sha('checked.txt')
    save('qc.json',dict(file=r,adapter=primer,**a))
    if a['status']['kept']<100000:raise ValueError('too few reads')
