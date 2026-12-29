"""Exhaustive local search of blinded coordinates. No sequence or annotation prefilter."""
from pathlib import Path
import csv
import hashlib
import json
import re
import resource
import subprocess as sp
import time
from functools import lru_cache

def read(p):return json.loads(Path(p).read_text())
def rows(p):
    with open(p) as f:return list(csv.DictReader(f,delimiter='\t'))
def digest(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(p,obj):Path(p).write_text(json.dumps(obj,indent=2)+'\n')
def token(label):
    m=re.fullmatch(r'(Q\d{6}|F\d{2})(?:\.pdb)?(?:_A)?',label)
    if not m:raise ValueError(label)
    return m[1]

def search(base,entries,threads):
    binary='../foldseek/bin/foldseek'
    if digest('../seeds/foldseek.tar.gz')!='322a33e62ac13b63b5f467b825c3c295b129deb4e0f0a445122478fee07859cf':
        raise ValueError('Foldseek release archive')
    version=sp.check_output([binary,'version'],text=True).strip()
    if version!='b853a934220a12e4a1815dbc7640b88dc9f17c75':raise ValueError(version)
    times=[]
    def run(label,*args):
        t=time.monotonic()
        cmd=[binary,*args,'--threads',str(threads)]
        with open(label+'.log','w') as log:
            sp.run(cmd,stdout=log,stderr=sp.STDOUT,check=True)
        times.append(dict(step=label,cmd=cmd,seconds=round(time.monotonic()-t,3),
            peak_child_kib=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss))
        save('steps.json',times)
    lengths={k:int(r['length']) for k,r in entries.items()}
    for db,folder,prefix in [('q','query','Q'),('t','reference','F')]:
        run(db,'createdb',str(base/folder),db,'--write-lookup','1')
        ids=[token(l.split('\t')[1]) for l in Path(db+'.lookup').read_text().splitlines()]
        expected={k for k in lengths if k.startswith(prefix)}
        if len(set(ids))!=len(ids) or set(ids)!=expected:
            save('coverage-error.json',dict(omitted=sorted(expected-set(ids)),extra=sorted(set(ids)-expected)))
            raise ValueError('database membership')
        lookup={int(a):token(b) for a,b,*_ in (l.split('\t') for l in Path(db+'.lookup').read_text().splitlines())}
        # Foldseek's sequence record includes the newline and terminal null.
        indexed={lookup[int(i)]:int(n)-2 for i,_,n in (l.split() for l in Path(db+'.index').read_text().splitlines())}
        if indexed!={k:lengths[k] for k in expected}:raise ValueError('indexed lengths')
    run('alignment','search','q','t','align','tmp','--exhaustive-search','1','-e','0.001','-a','1')
    fields='query,target,evalue,qstart,qend,tstart,tend,qlen,tlen,bits'
    run('export','convertalis','q','t','align','raw.tsv','--format-output',fields)
    @lru_cache(maxsize=256)
    def confidence(k):
        file=base/('query' if k.startswith('Q') else 'reference')/(k+'.pdb')
        if digest(file)!=entries[k]['sha256']:raise ValueError('coordinate file')
        values=[round(float(row[60:66])*100) for row in file.open('rb')
                if row.startswith(b'ATOM  ') and row[12:16]==b' CA ']
        if len(values)!=lengths[k] or not all(0<=v<=10000 for v in values):raise ValueError(k)
        return values
    total=0
    with open('matches.tsv','w') as f:
        print(*fields.split(','),'qsum100','tsum100','pass',sep='\t',file=f)
        for line in open('raw.tsv'):
            query,target,e,a,b,c,d,m,n,bits=line.split()
            q,t=token(query),token(target)
            x,y,u,v,M,N=map(int,[a,b,c,d,m,n])
            assert 1<=x<=y<=M==lengths[q] and 1<=u<=v<=N==lengths[t]
            qsum=sum(confidence(q)[x-1:y])
            tsum=sum(confidence(t)[u-1:v])
            ok=float(e)<=.0001 and (y-x+1)*5>=3*M and (v-u+1)*5>=3*N and qsum>=7000*(y-x+1) and tsum>=7000*(v-u+1)
            print(q,t,e,x,y,u,v,M,N,bits,qsum,tsum,int(ok),sep='\t',file=f)
            total+=1
    return dict(binary=digest(binary),version=version,steps=times,raw_hits=total,
                files={k:digest(k) for k in ('q.lookup','t.lookup','q.index','t.index','matches.tsv','raw.tsv')})

def full():
    base=Path('../forming')
    report=read(base/'index.json')
    if not report['passable']:raise ValueError('reference gap')
    if digest(base/'coordinates.tsv')!=report['receipts']['coordinates.tsv']:raise ValueError('manifest')
    entries={r['file']:r for r in rows(base/'coordinates.tsv')}
    assert len(entries)==report['query_files']+sum(report['references'].values())
    result=search(base,entries,24)
    save('index.json',dict(queries=report['query_files'],references=report['references'],**result))
def self_test():
    # A single file against itself tests coordinate import, lengths and interval numbering.
    # No family reference, no annotation and no study scoring are used here.
    import gzip
    previous=Path('../v6-005')
    data=read(previous/'entries.json')[0]
    assert (previous/'checked').exists() and digest(previous/'index.json')=='b4e3e433e08839001b1723bef3b3a2507fd6483f3e7cd11c01e4bd8807196a51'
    assert digest(previous/'entries.json')==read(previous/'index.json')['receipt']
    raw=gzip.decompress((previous/'pdb'/(data['accession']+'.pdb.gz')).read_bytes())
    assert hashlib.sha256(raw).hexdigest()==data['sha256']
    body=raw[raw.index(b'\nATOM  ')+1:]
    entries={}
    for folder,label in [('query','Q000000'),('reference','F00')]:
        Path(folder).mkdir()
        path=Path(folder)/(label+'.pdb')
        path.write_bytes(body)
        entries[label]=dict(length=data['length'],sha256=digest(path))
    report=search(Path('.'),entries,1)
    assert report['raw_hits']==1
    match=rows('matches.tsv')[0]
    assert int(match['qstart'])==int(match['tstart']) and int(match['qend'])==int(match['tend'])
    assert match['qsum100']==match['tsum100']
    save('index.json',dict(self_test=True,version=report['version'],source=data['sha256'],files=report['files']))

if __name__=='__main__':
    if Path.cwd().name=='shapes':full()
    elif Path.cwd().name.startswith('shape-self'):self_test()
    else:raise ValueError('stage')
