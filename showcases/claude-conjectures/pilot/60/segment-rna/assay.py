"""A controls. Align without access to the labels, then compare classes with truth."""
import subprocess as sp
import pysam
from pathlib import Path
from collections import Counter,defaultdict
import json
import time
import resource
import re

design=json.loads(Path('design.json').read_text())
def run(args,name):
    with open(name+'.log','w') as log:
        start=time.monotonic()
        sp.run(args,stdout=log,stderr=sp.STDOUT,check=True)
        print('seconds',round(time.monotonic()-start,3),'peak_kib',resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,file=log)
def call(x):return sp.check_output(x,text=True,stderr=sp.STDOUT).splitlines()[0]
tools=dict(star=call(['STAR','--version']),bowtie=call(['bowtie2','--version']),fastp=call(['fastp','--version']))
Path('index').mkdir()
run(['STAR','--runMode','genomeGenerate','--runThreadN','6','--genomeDir','index','--genomeFastaFiles','genome.fa',
     '--genomeSAindexNbases','12','--genomeChrBinNbits','14','--sjdbFileChrStartEnd','junctions.tab','--sjdbOverhang','99'],'star-index')
run(['STAR','--runThreadN','4','--genomeDir','index','--readFilesIn','long.fq','--outFilterMismatchNmax','1',
     '--outSAMtype','SAM','--outSAMunmapped','Within','--outFileNamePrefix','messages.'],'star')
run(['bowtie2-build','--threads','5','genome.fa','short'],'bowtie-index')
run(['fastp','--in1','small.fq','--out1','trim.fq','--adapter_sequence',design['adapter'],'--thread','3',
     '--length_required','18','--disable_trim_poly_g','--dont_eval_duplication'],'trim')
for index in ('short','family'):
    if index=='family':run(['bowtie2-build','families.fa',index],'family-index')
    run(['bowtie2','-p','4','-x',index,'-k','2','--end-to-end','--score-min','L,0,0','--no-1mm-upfront',
         '-N','0','-L','18','-U','trim.fq','-S',index+'.sam'],'map-'+index)

def classify(m):
    if m.is_unmapped:return 'absent'
    if m.get_tag('NH')!=1:return 'multiple'
    a=m.reference_name
    blocks=m.get_blocks()
    gaps=[(x[1],y[0]) for x,y in zip(blocks,blocks[1:]) if y[0]>x[1]]
    if a.startswith('CP'):return 'native'
    if not gaps:
        if m.reference_start<2300<m.reference_end:return 'readthrough'
        return 'unspliced'
    if len(gaps)!=1:return 'other'
    x,y=gaps[0]
    if x<=2300 and y>=3700:return 'around'
    if m.reference_start<2300 or m.reference_end>3700:return 'edge'
    return 'core'

def readrows(path):
    hits=defaultdict(list)
    with pysam.AlignmentFile(path,'r') as f:
        for m in f.fetch(until_eof=True):
            if not m.is_unmapped:hits[m.query_name].append(m)
    return hits

by=defaultdict(Counter)
seen=set()
maps=json.loads(Path('../prepare/index.json').read_text())['placements']
with pysam.AlignmentFile('messages.Aligned.out.sam','r') as sam:
    for m in sam.fetch(until_eof=True):
        if m.is_secondary or m.is_supplementary:continue
        if m.query_name in seen: raise ValueError('duplicate vote')
        seen.add(m.query_name)
        result=classify(m)
        label=m.query_name.split('|')[0]
        if result=='native' and label in maps:
            loc=maps[label]
            if loc['contig']==m.reference_name and m.reference_start>=loc['start'] and m.reference_end<=loc['end']:result='known'
        by[label][result]+=1

short=readrows('short.sam')
family=readrows('family.sam')
ends=defaultdict(Counter)
for label in design['short']:
    for i in range(design['expected']):
        key=f'{label}|{i}'
        rows=short.get(key,[])
        sign='absent'
        if len(rows)>1:sign='multiple'
        if len(rows)==1:
            m=rows[0]
            sign='elsewhere'
            if m.reference_name=='end':
                for point,where in [(2300,'left'),(3700,'right')]:
                    if m.reference_start<point<m.reference_end:sign=where
        if sign not in ('left','right') and len(family.get(key,[]))==1:
            m=family[key][0]
            if m.is_reverse:sign=m.reference_name
        ends[label][sign]+=1

def vote(name,table,expected):
    return sum(table[name].values())==128 and table[name][expected]>=4
pos={'core':'core','edge':'edge','around':'around','dna':'unspliced','readthrough':'readthrough','repeat':'multiple'}
pos.update({k:'known' for k in design['known']})
shortpos={'left':'left','right':'right','repeat':'multiple','Athena':'Athena','Avmar1':'Avmar1'}
report=dict(tools=tools,ordinary=by,short=ends,known=design['known'],
    message_pass=bool(design['known']) and all(vote(k,by,v) for k,v in pos.items()) and not any(v['core'] for k,v in by.items() if k!='core'),
    short_pass=all(vote(k,ends,v) for k,v in shortpos.items()) and not any(v[w] for k,v in ends.items() for w in ['left','right'] if w!=k))
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
