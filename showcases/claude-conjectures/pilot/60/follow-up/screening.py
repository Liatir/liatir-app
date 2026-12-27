"""Rebuild the broad screen and specimen register. None of these are animal calls."""
import csv
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from collections import defaultdict, Counter
from pathlib import Path

def records(group, key):
    rows = json.loads(Path('..',group,'requests.json').read_text())
    r = next(x for x in reversed(rows) if x['label']==key and x['status']==200)
    f = Path('..',group,r['file'])
    assert hashlib.sha256(f.read_bytes()).hexdigest()==r['sha256']
    return f

def read(f):
    with open(f) as stream:
        return list(csv.DictReader(stream,delimiter='\t',quoting=csv.QUOTE_NONE))

def write(name, columns, rows):
    with open(name+'.tsv','x',newline='') as stream:
        w=csv.writer(stream,delimiter='\t',lineterminator='\n')
        w.writerow(columns.split())
        w.writerows(rows)

def sizes(path):
    data=json.loads(path.read_text())
    if not data['status']['success'] or data['status']['hits']!=len(data['results']):
        raise ValueError(f'Incomplete genome-size response in {path}')
    for item in data['results']:
        t=item['result']
        lineage={r['taxon_rank']:r['scientific_name'] for r in t['lineage']}
        field=t.get('fields',{})
        gs=field.get('genome_size',{})
        yield str(t['taxon_id']), (t['scientific_name'],lineage.get('phylum','unknown'),
             gs.get('value'),gs.get('aggregation_source'),field.get('assembly_span',{}).get('value'),
             field.get('ploidy',{}).get('value'))

goat={}
for r in json.loads(Path('../sizes/requests.json').read_text()):
    if r['label'].startswith('goat-'):
        goat.update(sizes(records('sizes',r['label'])))
runs={}
for i in range(4):
    for r in read(records('screen','pacbio-'+str(i))):
        runs[r['run_accession']]=r
missing=[]
by_species=defaultdict(list)
physical=defaultdict(list)
for i in range(4):
    for r in read(records('specimens','tissue-'+str(i))):
        key=r['run_accession']
        whole=' '.join(r[x] or '' for x in ['sample_alias','sample_title','tissue_lib','tissue_type']).replace('_',' ')
        if not re.search(r'\b(whole|entire)\b',whole,re.I): continue
        if key not in runs or any(r[x]!=runs[key][x] for x in ['sample_accession','tax_id','base_count']):
            missing.append(key)
            continue
        if not r['base_count'].isdigit():
            missing.append(key)
            continue
        r.update(runs[key])
        tax=r['tax_id']
        by_species[tax].append(r)
        # A voucher is stronger than an archive ID. Do not infer independence from an ID.
        ident=r['specimen_voucher'] or r['isolate'] or r['sample_accession']
        physical[tax,ident].append(r)
other=[]
summary=[]
listings=[]
clades=Counter()
for tax,rows in sorted(by_species.items()):
    name,clade,size,source,span,ploidy=goat.get(tax,(rows[0]['scientific_name'],'unknown',None,None,None,None))
    bases=sum(int(r['base_count']) for r in rows)
    depth=bases/(2*size) if size else None
    enough=bool(size and size<=1e9 and bases>=5e9 and depth>=20)
    if enough:
        clades[clade]+=1
        if clade not in 'Arthropoda Chordata Nematoda Cnidaria Mollusca Platyhelminthes Gastrotricha'.split():
            other.append([tax,name,clade])
    summary.append([tax,name,clade,size,source,span,ploidy,bases,depth,len(set(r['sample_accession'] for r in rows)),int(enough)])
for (tax,ident),rows in sorted(physical.items()):
    bases=0
    seen=set()
    reasons={'specimen and ploidy require verification'}
    for r in rows:
        digest=r['fastq_md5'] or r['run_accession']
        if digest in seen: reasons.add('duplicate file')
        else: bases+=int(r['base_count'])
        seen.add(digest)
        text=' '.join(r[x] or '' for x in ['tissue_type','tissue_lib','sample_title','experiment_title','sex','sample_alias'])
        if re.search(r'\b(pool\w*|mixed|multiple|colony|individuals|specimens)\b',text,re.I): reasons.add('possible pool')
        if not re.search(r'\b(whole|entire)\b',r['tissue_type']+' '+r['tissue_lib'],re.I): reasons.add('whole tissue unverified')
        if not r['dev_stage']: reasons.add('stage unknown')
    size=goat.get(tax,(None,None,None))[2]
    listings.append([tax,ident,','.join(sorted(r['run_accession'] for r in rows)),','.join(sorted({r['sample_accession'] for r in rows})),
                     ','.join(sorted({r['dev_stage'] for r in rows})),','.join(sorted({r['sex'] for r in rows})),bases,
                     bases/(2*size) if size else None,' | '.join(sorted(reasons))])
write('species','taxon name phylum size source span ploidy bases nominalDepth samples screen',summary)
write('specimens','taxon label runs samples stages sex bases nominalDepth flags',listings)
out=dict(whole=len(summary),fiveGb=sum(r[7]>=5e9 for r in summary),eligible=sum(r[-1] for r in summary),
         pairs=sum(r[-1] and r[-2]>=2 for r in summary),clades=clades,other=other,
         unmatched=missing,missingSize=sum(not r[3] for r in summary),trials=dict(sizes(records('versions','goat'))))
out['copepodPerCopy']=7105019208/(2*out['trials']['1294199'][2]) if out['trials'].get('1294199',[None]*3)[2] else None
# The project title never assigns exposure. Cross-check the alias in BioSample.
rob=ET.parse(records('sizes','biosamples'))
aliases={x.get('accession'):x.findtext("Ids/Id[@db_label='Sample name']") for x in rob.iter('BioSample')}
roles=[]
for r in csv.DictReader(open('../review/rob1.tsv'),delimiter='\t'):
    name=aliases.get(r['biosample'])
    label=name.split()[0].lower() if name and name==r['alias'] else 'unresolved'
    roles.append([r['run'],r['biosample'],r['library'],name,label])
out['rob1']=Counter(r[-1] for r in roles)
write('rob1-roles','run sample library alias exposure',roles)
article=records('identities','PMC12220480').read_text()
out['rob1PublishedDesign']='8 ground samples' in article and '8 flight samples' in article
Path('first.json').write_text(json.dumps(out,indent=2)+'\n')
