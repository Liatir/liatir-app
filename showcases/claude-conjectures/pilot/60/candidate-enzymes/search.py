"""Produce blinded feature tables. Neither control gene names nor functional descriptions enter searches."""
from pathlib import Path
import gzip
import json
import re
import hashlib
import csv
import subprocess as sp
import shutil
import time
import resource
from Bio import SeqIO
from collections import defaultdict

def sha(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(p):return json.loads(Path(p).read_text())
def checked(p,h):
    if sha(p)!=h:raise ValueError('input digest '+str(p))
def rows(p):
    with open(p) as f:return list(csv.DictReader(f,delimiter='\t'))
base=Path('../lock')
checked(base/'index.json','293d04067687f0919ba3eccc99cb32ce118a600c3f089c886a53f2f7571ad301')
checked('../profiles/index.json','d8aca85dc743cd8d06f3dc82ffae54a3e3249cd9f68be5b4a3f2991cd3deb5d1')
# The published hash manifest duplicates only the non-label columns of the lock.
checked('../features/inputs.json',load('../features/index.json')['sha256'])
ledger=load('../features/inputs.json')
for k,h in ledger.items():checked(base/k,h)
stage=Path.cwd().name
sources={'1':['UP000683925','UP000688137'],'2':['UP001701489','UP001701514']}
tasks=[]
def run(label,cmd):
    t=time.monotonic()
    with open(label+'.log','w') as log:
        sp.run(cmd,stdout=log,stderr=sp.STDOUT,check=True)
    tasks.append(dict(name=label,seconds=round(time.monotonic()-t,3),
                      max_child_kib=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss))
    Path('steps.json').write_text(json.dumps(tasks,indent=2)+'\n')
def make(seq):
    if seq in sources:return '../anonymous/set'+seq+'.fa'
    dst=Path(seq+'.fa')
    with gzip.open('../relative-files/'+seq+'.faa.gz','rt') as f,dst.open('w') as out:
        for i,r in enumerate(SeqIO.parse(f,'fasta')):
            print('>'+seq+'_'+str(i),str(r.seq).rstrip('*'),sep='\n',file=out)
    return str(dst)
def save(meta,files):
    meta.update(stage=stage,times=tasks,files={str(f):sha(f) for f in files})
    Path('index.json').write_text(json.dumps(meta,indent=2)+'\n')
def hmm():
    profiles=load('../profiles/index.json')['profiles']
    with open('domains.hmm','wb') as out:
        for fam,m in sorted(profiles.items()):
            path=Path('../profiles')/(fam+'.hmm')
            checked(path,m['digest'])
            with path.open('rb') as f:shutil.copyfileobj(f,out)
    inputs={k:make(k) for k in ['1','2']+sources['1']+sources['2']}
    inputs['external']='../outgroups/ifp2.fa'
    inputs['authors']='../aliases/verified.fa'
    if Path(inputs['authors']).stat().st_size==0:del inputs['authors']
    count={}
    files=[]
    for k,data in inputs.items():
        out=k+'.dom'
        run(k,['hmmsearch','--cpu','4','--noali','--domtblout',out,'-o','/dev/null','domains.hmm',data])
        assert Path(out).read_text().rstrip().endswith('# [ok]')
        files.append(out)
        with open(data) as f:count[k]=sum(l.startswith('>') for l in f)
    assert count['1']==39642 and count['2']==26996
    save(dict(counts=count),files)
def pair(i):
    species=next(k for k in sources if i in sources[k])
    db={k:make(k) for k in [species,i]}
    for k,fn in db.items():run('db-'+k,['diamond','makedb','--threads','4','--in',fn,'--db',k])
    if sp.check_output(['diamond','version'],text=True).strip()!='diamond version 2.1.9':raise ValueError('DIAMOND release')
    tables=[]
    fields='qseqid sseqid bitscore qstart qend sstart send qlen slen'.split()
    for tag,a,b in [('forward',species,i),('reverse',i,species)]:
        out=tag+'.tsv'
        run(tag,['diamond','blastp','--threads','5','--sensitive','--masking','1','-e','10','--top','1',
                 '--query',db[a],'--db',b,'--out',out,'--outfmt','6',*fields])
        tables.append(out)
    def hits(path):
        best=defaultdict(list)
        with open(path) as f:
            for l in f:
                a,b,score,*num=l.split()
                x,y,u,v,m,n=map(int,num)
                best[a].append((float(score),b,(y-x+1)*5>=3*m and (v-u+1)*5>=3*n))
        for a,items in best.items():
            items.sort(reverse=True)
            if items[0][2] and (len(items)==1 or items[0][0]>items[1][0]):yield a,items[0][1]
    fwd,rev=[dict(hits(path)) for path in tables]
    both={a:b for a,b in fwd.items() if rev.get(b)==a}
    # Independent tabular reader, requiring a unique best score before checking reciprocal coverage.
    def check(p):
        allrows=defaultdict(list)
        with open(p) as f:
            for r in csv.DictReader(f,fieldnames=fields,delimiter='\t'):
                allrows[r['qseqid']].append(r)
        out={}
        for q,group in allrows.items():
            peak=max(float(r['bitscore']) for r in group)
            top=[r for r in group if float(r['bitscore'])==peak]
            if len(top)!=1:continue
            r=top[0]
            if all((int(r[s+'end'])+1-int(r[s+'start']))/int(r[s+'len'])>=.6 for s in 'qs'):out[q]=r['sseqid']
        return out
    a,b=map(check,tables)
    assert {(k,v) for k,v in a.items()} & {(v,k) for k,v in b.items()}==set(both.items())
    with open('pairs.tsv','w') as out:
        print('id','relative',sep='\t',file=out)
        for k,v in sorted(both.items()):print(k,v,sep='\t',file=out)
    save(dict(organism=i,set=species,pairs=len(both),independent=True),tables+['pairs.tsv'])
def mobile():
    assembly=load('../assembly-files/index.json')
    coords=rows(base/'input.tsv')
    paths=[]
    for i,rec in enumerate([r for r in assembly['transfers'] if r['file'].endswith('.fna.gz')],1):
        p=Path('../assembly-files')/rec['file']
        checked(p,rec['sha256'])
        name=str(i)
        with gzip.open(p,'rb') as src,open(name+'.fa','wb') as dst:shutil.copyfileobj(src,dst)
        out=name+'.tsv'
        run('dna-'+name,['makeblastdb','-in',name+'.fa','-dbtype','nucl','-out',name])
        run('repeat-'+name,['blastn','-query','../element-files/elements.fa','-task','blastn','-db',name,
             '-num_threads','3','-evalue','1e-10','-perc_identity','70','-max_target_seqs','100000',
             '-outfmt','6 qseqid sseqid sstart send length evalue pident','-out',out])
        paths.append(out)
    intervals=defaultdict(lambda:defaultdict(list))
    for path in paths:
        for l in open(path):
            q,c,x,y,n,e,p=l.split()
            if int(n)>=80:intervals[c][q].append((min(int(x),int(y))-1,max(int(x),int(y))))
    with open('overlap.tsv','w') as out:
        print('id','cds','inside','element',sep='\t',file=out)
        for r in coords:
            segments=[tuple(map(int,a.split('-'))) for a in r['coordinates'].split(',')]
            total=sum(b-a for a,b in segments)
            def amount(hits):
                bases=set()
                for a,b in segments:
                    for x,y in hits:
                        if a<y and b>x:bases.update(range(max(a,x),min(b,y)))
                return len(bases)
            n,k=max([(amount(hits),q) for q,hits in intervals[r['contig']].items()] or [(0,'')])
            print(r['id'],total,n,k,sep='\t',file=out)
    save(dict(denominator=len(coords)),paths+['overlap.tsv'])
def outgroups():
    manifest=load('../outgroups/index.json')
    paths=[]
    for i,code in enumerate(['GCA_025491095.1','GCA_019059635.1']):
        filename='../outgroups/out'+str(i)+'.fa'
        checked(filename,manifest[code]['genome'])
        name=str(i)
        run('db-'+name,['makeblastdb','-in',filename,'-dbtype','nucl','-out',name])
        output=name+'.tsv'
        run('search-'+name,['tblastn','-query','../profiles/structural.fa','-db',name,'-num_threads','4',
            '-evalue','1e-5','-max_target_seqs','10000','-outfmt','6 qseqid sseqid qstart qend qlen sstart send sframe evalue bitscore','-out',output])
        paths.append(output)
    families=load('../profiles/index.json')['references']
    summary={}
    for path in paths:
        observed=defaultdict(set)
        for l in open(path):
            q,c,x,y,n,*other=l.split()
            if 5*(int(y)-int(x)+1)>=3*int(n):observed[families[q]['family']].add(c)
        summary[path]={k:len(observed[k]) for k in sorted({v['family'] for v in families.values()})}
    save(dict(contigs=summary),paths)
if stage=='domains':hmm()
elif stage=='mobile-map':mobile()
elif stage=='external-map':outgroups()
elif re.fullmatch('relative-[0-3]',stage):pair((sources['1']+sources['2'])[int(stage[-1])])
else:raise ValueError(stage)
