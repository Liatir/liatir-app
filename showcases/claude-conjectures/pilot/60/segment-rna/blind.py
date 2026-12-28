"""Blinded ordinary RNA throughput. The trial has no stage for target counts."""
from pathlib import Path
import concurrent.futures
import csv
import json
import hashlib
import time
import subprocess as sp
import runpy
import resource
import pysam

def read(path):return json.loads(Path(path).read_text())
def sha(path):
    with Path(path).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(obj):Path('index.json').write_text(json.dumps(obj,indent=2)+'\n')
def run(name,args):
    start=time.monotonic()
    with open(name+'.log','w') as log:
        sp.run(args,stdout=log,stderr=sp.STDOUT,check=True)
    return dict(seconds=round(time.monotonic()-start,2),peak_children_kib=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)
assert read('../assay/index.json')['message_pass']
assert read('../annotation/index.json')['containment_agrees']
name=Path.cwd().name
if name=='mask':
    masks={}
    rows=list(csv.DictReader(open('../annotation/inventory.tsv'),delimiter='\t'))
    assert len(rows)==1143
    for r in rows:
        masks.setdefault(r['chromosome'],[]).append((max(0,int(r['start'])-500),int(r['end'])+500))
    with pysam.FastxFile('../assay/genome.fa') as src,open('masked.fa','w') as dest:
        for record in src:
            seq=bytearray(record.sequence.upper(),'ascii')
            for x,y in masks.get(record.name,[]):
                y=min(y,len(seq))
                seq[x:y]=b'N'*(y-x)
            print('>'+record.name,seq.decode(),sep='\n',file=dest)
    with pysam.FastxFile('masked.fa') as src:
        remaining=set(masks)
        for record in src:
            if record.name in masks:
                remaining.remove(record.name)
                for x,y in masks[record.name]:assert set(record.sequence[x:y])=={'N'}
        assert not remaining
    Path('idx').mkdir()
    result=run('masked-index',['STAR','--runMode','genomeGenerate','--runThreadN','6','--genomeDir','idx',
               '--genomeFastaFiles','masked.fa','--genomeSAindexNbases','12','--genomeChrBinNbits','14'])
    save(dict(masked=len(rows),flank=500,sha256=sha('masked.fa'),build=result))
else:
    mask=read('../mask/index.json')
    assert mask['masked']==1143 and sha('../mask/masked.fa')==mask['sha256']
    trials={'blind-old':('SRR7962068','SRR796/008',27296479,
            [('4e74e61bbc0961fa9461b82c79e2ba8b',2313477812),('7e3530dc46ecaed72431d8bd79e30b85',2429073892)]),
            'blind-new':('SRR27129953','SRR271/053',16641634,
            [('dbd1e55453652ceae01f9b6f5b320828',1505914341),('a256ea9c51a41214b002a6e88bc685d2',1514397393)])}
    acc,sub,n,files=trials[name]
    rows=list(csv.DictReader(open('../prepare/roles.tsv'),delimiter='\t'))
    assert [r['role'] for r in rows if r['run']==acc]==['timing only']
    transfer=runpy.run_path('ranges.py')['transfer']
    def fetch(i):
        fn=acc+'_'+str(i+1)+'.fastq.gz'
        item=transfer(fn,'https://ftp.sra.ebi.ac.uk/vol1/fastq/'+sub+'/'+acc+'/'+fn,*files[i],workers=6)
        Path(fn+'.json').write_text(json.dumps(item,indent=2)+'\n')
        return item
    begin=time.monotonic()
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        received=list(pool.map(fetch,range(2)))
    download=round(time.monotonic()-begin,3)
    trim=run('trim',['fastp','-i',acc+'_1.fastq.gz','-I',acc+'_2.fastq.gz','-o','r1.fq.gz','-O','r2.fq.gz','-w','4',
        '--detect_adapter_for_pe','--length_required','35','--dont_eval_duplication'])
    counts=read('fastp.json')['summary']
    assert counts['before_filtering']['total_reads']==2*n
    align=run('star',['STAR','--genomeDir','../mask/idx','--readFilesIn','r1.fq.gz','r2.fq.gz','--readFilesCommand','zcat',
        '--runThreadN','6','--outSAMtype','None','--outSJtype','None','--outReadsUnmapped','None'])
    # Only the aggregate counters survive. Reject any per-site STAR file with data.
    assert not list(Path('.').glob('Aligned*')) and not any(p.stat().st_size for p in Path('.').glob('SJ.out.tab'))
    stats=dict([s.strip() for s in line.split('|',1)] for line in Path('Log.final.out').read_text().splitlines() if '|' in line)
    total=int(stats['Number of input reads'])
    assert total*2==counts['after_filtering']['total_reads']
    unique=int(stats['Uniquely mapped reads number'])
    multi=int(stats['Number of reads mapped to multiple loci'])
    assert total==unique+multi+sum(int(v) for k,v in stats.items() if k.startswith('Number of reads unmapped:') or k=='Number of reads mapped to too many loci')
    save(dict(accession=acc,excluded=True,reference=mask['sha256'],inputs=received,seconds_download=download,trim=trim,
              map=align,pairs=n,trimmed=total,unique=unique,multiple=multi,remaining=total-unique-multi,
              pairs_per_sec=round(total/align['seconds'],1),wall_seconds=round(time.monotonic()-begin,2),counts_agree=True))
