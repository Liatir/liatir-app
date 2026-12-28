"""Lock eligible references with release membership, taxonomy and local sequence exclusion."""
from pathlib import Path
from Bio import AlignIO, SeqIO
from Bio.Align import MultipleSeqAlignment
import hashlib
import csv
import json
from urllib.parse import urlencode
import subprocess as sp
import re
import time
from collections import defaultdict, Counter

src=Path('../sources/reference-lock')
seeds=Path('../seeds')
anon=Path('../anonymous')
def sha(file):
    with open(file,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(file):return json.loads(Path(file).read_text())
def saved(label):
    row=next(x for x in read(src/'requests.json') if x['label']==label and x['status']==200)
    f=src/row['file']
    assert sha(f)==row['sha256']
    return list(csv.DictReader(open(f),delimiter='\t',quoting=csv.QUOTE_NONE))
assert sha(anon/'controls.fa')==read(anon/'index.json')['filter']
tables=read(seeds/'index.json')['families']
ids=defaultdict(dict)
raw={}
pieces={}
with open('filter.fa','w') as f:
    for fam,meta in sorted(tables.items()):
        sto=seeds/(fam+'.sto')
        assert sha(sto)==meta['sha256']
        raw[fam]=AlignIO.read(sto,'stockholm')
        for line in sto.read_text().splitlines():
            if line.startswith('#=GS') and line.split()[2]=='AC':
                _,name,_,acc=line.split()[:4]
                ids[fam][name]=acc
        for seq in raw[fam]:
            version=ids[fam][seq.id]
            uid='R'+str(len(pieces))
            pieces[uid]=(fam,seq.id,version)
            print('>'+uid,str(seq.seq).upper().replace('-','').replace('.',''),sep='\n',file=f)
refs={}
for fam in ['PF13843','PF18758','PF07592','PF02735']:
    # One core per cutter class. Use both Ku subunits as repair references.
    pool=saved(fam)
    seen=set()
    for r in pool:
        acc=r['Entry']
        if not r['AlphaFoldDB'] or r['Organism (ID)'] in seen:continue
        if fam=='PF02735' and not {'PF03731','PF02735','PF03730'}<=set(r['Pfam'].split(';')):continue
        if fam=='PF18758' and r['Pfam'].strip(';')!='PF18758':continue
        if not 200<=int(r['Length'])<=1800:continue
        seen.add(r['Organism (ID)'])
        refs[acc]=dict(family=fam,row=r)
        if len(seen)==6:break
# Obtain current primary accessions and taxon IDs. Drop obsolete or redirected seed identifiers.
want=sorted({v.split('.')[0] for _,_,v in pieces.values()} | set(refs))
uniprot={}
requests=[]
for part,i in enumerate(range(0,len(want),50)):
    group=want[i:i+50]
    assert all(re.fullmatch('[A-Z0-9]+',k) for k in group)
    query=' OR '.join('accession:'+k for k in group)
    url='https://rest.uniprot.org/uniprotkb/search?'+urlencode(dict(query=query,format='tsv',size=100,
                 fields='accession,organism_id,sequence,version,sequence_version'))
    fn='members-'+str(part)+'.txt'
    time.sleep(1)
    sp.run(['curl','-fsSL','--max-time','90','--retry','2',url,'-o',fn],check=True)
    requests.append(dict(url=url,sha256=sha(fn)))
    for r in csv.DictReader(open(fn),delimiter='\t'):
        if r['Entry'] in group:uniprot[r['Entry']]=r
Path('requests.json').write_text(json.dumps(requests,indent=2)+'\n')
with open('filter.fa','a') as f:
    for k,r in sorted(uniprot.items()):print('>'+k,r['Sequence'],sep='\n',file=f)
def execute(cmd):
    with open('programs.log','a') as log:sp.run(cmd,stdout=log,stderr=sp.STDOUT,check=True)
execute(['makeblastdb','-in',str(anon/'controls.fa'),'-dbtype','prot','-out','background'])
execute(['blastp','-db','background','-query','filter.fa','-seg','no','-num_threads','4','-evalue','10',
         '-comp_based_stats','0','-outfmt','6 qseqid qlen slen qstart qend sstart send length nident','-out','filter.matches'])
excluded=set()
with open('filter.matches') as f:
    for line in f:
        token,*nums=line.split()
        q,s,a,b,c,d,length,matched=map(int,nums)
        if matched*10>=9*length and ((b-a+1)*5>=4*q or (d-c+1)*5>=4*s):excluded.add(token)
def check(k):
    if k not in uniprot:return 'unknown'
    if uniprot[k]['Organism (ID)'] in {'5888','5911'}:return 'tested'
    if k in excluded:return 'similar'
    return 'kept'
groups=defaultdict(list)
excluded_counts=defaultdict(Counter)
with open('members.tsv','w') as f:
    print('family','entry','version','taxon','current_sequence_version','state',sep='\t',file=f)
    for uid,(fam,name,version) in pieces.items():
        k=version.split('.')[0]
        state=check(k)
        if state=='kept' and uid in excluded:state='similar-domain'
        if state=='kept' and re.search(r'_(PARTE|TETTH)/',name):raise ValueError(name)
        excluded_counts[fam][state]+=1
        if state=='kept':groups[fam].append(name)
        r=uniprot.get(k,{})
        print(fam,name,version,r.get('Organism (ID)',''),r.get('Sequence version',''),state,sep='\t',file=f)
profiles={}
for fam,a in raw.items():
    kept=MultipleSeqAlignment([s for s in a if s.id in groups[fam]])
    assert len(kept)==len(groups[fam]) and len(kept)>1
    AlignIO.write(kept,fam+'.sto','stockholm')
    execute(['hmmbuild','--amino','-n',fam,fam+'.hmm',fam+'.sto'])
    fields=dict((l.split()[0],l.split()[1]) for l in open(fam+'.hmm') if l.startswith(('LENG','NAME','NSEQ')))
    assert int(fields['NSEQ'])==len(kept) and fields['NAME']==fam
    profiles[fam]=dict(counts=excluded_counts[fam],length=int(fields['LENG']),digest=sha(fam+'.hmm'),alignment=sha(fam+'.sto'))
accepted={}
with open('structural.fa','w') as f:
    for k,spec in refs.items():
        row=spec['row']
        state=check(k)
        if state!='kept':continue
        r=uniprot[k]
        if (row['Organism (ID)'],row['Entry version'],row['Sequence version'])!=(r['Organism (ID)'],r['Entry version'],r['Sequence version']):raise ValueError(k)
        accepted[k]=dict(family=spec['family'],taxon=r['Organism (ID)'],version=r['Entry version'],
            sequence_version=r['Sequence version'],length=len(r['Sequence']),sha256=hashlib.sha256(r['Sequence'].encode()).hexdigest())
        print('>'+k,r['Sequence'],sep='\n',file=f)
report=dict(profiles=profiles,references=accepted,have=Counter(r['family'] for r in accepted.values()),
            list_sha256=sha('members.tsv'),blastp=sp.check_output(['blastp','-version'],text=True).splitlines()[0])
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
