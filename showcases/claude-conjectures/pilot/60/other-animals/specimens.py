"""Physical evidence carried by the saved screen. Never open reads to decide eligibility."""
from collections import Counter,defaultdict
import csv
import json
from pathlib import Path
import re
import hashlib

source=Path('../sources')
def rows(name):return list(csv.DictReader(open(source/'screening'/(name+'.tsv')),delimiter='\t'))
def frame(point,label):
    d=source/point
    r=next(r for r in json.loads((d/'requests.json').read_text()) if r['label']==label and r['status']==200)
    f=d/r['file']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==r['sha256']
    return csv.DictReader(open(f),delimiter='\t')
screen={r['taxon']:r for r in rows('species') if r['screen']=='1'}
assert len(screen)==338
data={}
other={}
for i in range(4):
    for row in frame('screen','pacbio-'+str(i)):
        if row['tax_id'] in screen:data[row['run_accession']]=row
    for row in frame('specimens','tissue-'+str(i)):
        if row['tax_id'] in screen:other[row['run_accession']]=row
specimens=[]
for r in rows('specimens'):
    tax=r['taxon']
    if tax not in screen:continue
    group=screen[tax]
    ids=r['runs'].split(',')
    primary=[data[x] for x in ids]
    physical=[other[x] for x in ids]
    assert all(v['specimen_voucher'] or v['isolate'] or v['sample_accession'] for v in physical)
    flags=set(r['flags'].split(' | '))-{'specimen and ploidy require verification'}
    if group['ploidy']!='2':flags.add('two copies uncertain')
    if not all(v['specimen_voucher'] or v['isolate'] for v in physical):flags.add('archive id only')
    if len(r['samples'].split(','))>1:flags.add('several samples for one label')
    if 40*float(group['size'])>int(r['bases']):flags.add('insufficient nominal depth')
    if not all(v['fastq_md5'] for v in primary):flags.add('missing checksum')
    if any(re.search(r'\b(pool\w*|mixed|multiple|colony|individuals|specimens)\b',
                     ' '.join(v.values()).replace('_',' '),re.I) for v in physical):flags.add('possible pool')
    projects=','.join(sorted(set(v['study_accession'] for v in primary)))
    instruments=','.join(sorted(set(v['instrument_model'] for v in primary)))
    hint=all(re.search(r'\b(HiFi|CCS|circular consensus)\b',' '.join(v.values()).replace('_',' '),re.I) for v in primary)
    specimens.append(dict(**r,organism=group['name'],project=projects,instrument=instruments,
                          accuracy_label=int(hint),filters=' | '.join(sorted(flags)),screen_pass=int(not flags)))
with open('register.tsv','w') as f:
    writer=csv.DictWriter(f,fieldnames=list(specimens[0]),delimiter='\t',lineterminator='\n')
    writer.writeheader()
    writer.writerows(specimens)
sufficient=Counter(v['taxon'] for v in specimens if float(v['nominalDepth'])>=20)
review=Counter(v['taxon'] for v in specimens if v['screen_pass'])
report=dict(species=len(screen),labels=len(specimens),at_depth=sum(sufficient.values()),two_depth=sum(n>=2 for n in sufficient.values()),
            with_fields=sum(review.values()),two_fields=sum(n>=2 for n in review.values()),review=sorted(k for k,n in review.items() if n>=2),
            flags=Counter(f for v in specimens for f in v['filters'].split(' | ') if f),
            explicit_accuracy=sum(v['accuracy_label'] for v in specimens))
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
