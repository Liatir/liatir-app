"""Instrument the original programs. The CLI shell's time output misses their children."""
from pathlib import Path
import csv
import json
import hashlib
import time
import subprocess as sp
import re
import pysam

root=Path('../dna')
work=root/'work/single-animals'
def read(p):return json.loads(Path(p).read_text())
def sha(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
aa=read(work/'assemble-VAGA-a.json')
mm=read(work/'map-VAGA-a.json')
prior=read('../vaga-review/index.json')
assert prior['independent'] and read('../exact-audit/index.json')['independent']
n=Path.cwd().name
original=root/'inputs'/aa['input']['name']
receipt=read(root/(original.name+'.json'))
assert receipt['sha256']=='924c3701763fec5a8102b4a66c30f3282c5d98921279a88db704c9b03d59cfb2'
assert sha(original)==receipt['sha256']
data=next(csv.DictReader(open('../sources/animals-archive/SRR35653256-1.txt'),delimiter='\t'))
assert data['fastq_md5']==receipt['md5'] and data['run_accession']=='SRR35653256'
assert int(data['read_count'])==mm['reads']
size=int(data['base_count'])/1e9
folder=root/'animals/p0/.local/share/app.liatir.app/native-tools/aa96c3df397d5a474cd93330448263a328e9250d6b2c59195a58499c2bb5894d/venv/bin'
programs={k:folder/k for k in ['minimap2','samtools']}
programs['hifiasm']=Path('/usr/local/bin/hifiasm')
records=[]
def measure(label,args):
    cmd=programs[args[0]]
    t=time.monotonic()
    with open(label+'.log','w') as log:
        sp.run(['/usr/bin/time','-f','%M','-o',label+'.kib',str(cmd),*map(str,args[1:])],stdout=log,stderr=sp.STDOUT,check=True)
    records.append(dict(name=label,program=sha(cmd),rss_kib=int(Path(label+'.kib').read_text()),
                        elapsed=round(time.monotonic()-t,3),bytes={a.name:a.stat().st_size for a in Path('.').iterdir() if a.is_file()}))
    Path('steps.json').write_text(json.dumps(records,indent=2)+'\n')
report={}
if n=='measure-assembly':
    letters=0
    count=0
    with pysam.FastxFile(str(original)) as f,open('reads.fa','w') as out:
        for r in f:
            print('>'+r.name,r.sequence,sep='\n',file=out)
            letters+=len(r.sequence)
            count+=1
            if letters>=8_000_000_000:break
    assert aa['used']==dict(letters=letters,reads=count)
    measure('assemble',['hifiasm','-o','a','-t','16','reads.fa'])
    measure('correct',['hifiasm','-o','a','-t','16','--hom-cov',aa['depth'],'reads.fa'])
    check=hashlib.sha256()
    with open('a.bp.p_ctg.gfa') as g:
        for line in g:
            if line.startswith('S\t'):
                _,name,s,*_=line.split('\t')
                check.update(('>'+name+'\n'+s.upper()+'\n').encode())
    report.update(reference=aa['fastaSha256'],repeat=check.hexdigest(),identical=check.hexdigest()==aa['fastaSha256'])
elif n=='measure-map':
    assert sha(work/'VAGA.fa')==aa['fastaSha256']
    measure('align',['minimap2','-ax','map-hifi','--secondary=no','-Y','-Q','-t','16','-o','aligned.sam',work/'VAGA.fa',original])
    measure('select',['samtools','view','-@','16','-F','0x104','-q','30','-O','bam,level=1','-o','part.bam','aligned.sam'])
    measure('order',['samtools','sort','-@','16','-m','1G','-T','temp','-o','order.bam','part.bam'])
    measure('index',['samtools','index','-@','16','order.bam'])
    def aligned(p):
        with pysam.AlignmentFile(str(p),'rb') as f:return f.mapped,f.unmapped
    assert aligned('order.bam')==aligned(work/'VAGA-a.bam')
    hits=sum(int(s) for s in re.findall(r' mapped (\d+) sequences',Path('align.log').read_text()))
    assert hits==mm['reads']
    report.update(reads=hits,matched_counts=True)
else:raise ValueError(n)
def elapsed(label):return prior['timing'][label+'-VAGA-a']['seconds']
def extra(label):return read('../records/'+label+'.run.json')['run']['steps'][0]['durationMs']/1000
parts=[v['seconds'] for k,v in prior['timing'].items() if k.startswith('sites-')]
timing=dict(download=receipt['seconds'],assemble=elapsed('assemble'),align=elapsed('map'),look=elapsed('look'),
    search_parallel=max(parts),lock=elapsed('lock'),legacy_check=read(root/'records/animals/recheck.run.json')['run']['steps'][0]['durationMs']/1000,
    exact=extra('exact'),exact_check=extra('exact-audit'),mask_check=extra('vaga-review'))
rate=1.472+480*.10/720
estimate=sum(timing.values())*rate/3600
report.update(steps=records,max_process_kib=max(r['rss_kib'] for r in records),original_seconds=timing,
              input_bytes=receipt['size'],gigabases=size,rate=rate,full_server_equivalent=estimate,usd_per_gb=estimate/size,
              assembly_fraction=prior['fraction'],pairs=0,usd_per_usable_pair=None)
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
