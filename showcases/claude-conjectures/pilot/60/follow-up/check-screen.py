"""An independent aggregation of nominal species depth. No site or species verdict."""
import csv
from collections import Counter
import json
from pathlib import Path
import re
import xml.dom.minidom as dom

first=json.loads(Path('first.json').read_text())
size={}
for path in Path('../sizes').glob('goat-*-1.txt'):
    for result in json.loads(path.read_text())['results']:
        t=result['result']
        size[str(t['taxon_id'])]=t.get('fields',{}).get('genome_size',{}).get('value')
bases=Counter()
for path in Path('../specimens').glob('tissue-*-1.txt'):
    lines=path.read_text().splitlines()
    fields=lines[0].split('\t')
    for line in lines[1:]:
        r=dict(zip(fields,line.split('\t'),strict=True))
        terms=set(re.findall(r'\w+',(' '.join(r[k] for k in ('sample_title','sample_alias','tissue_lib','tissue_type'))).lower().replace('_',' ')))
        if terms.intersection({'whole','entire'}) and r['base_count'].isdecimal():
            bases[r['tax_id']]+=int(r['base_count'])
broad={t for t,n in bases.items() if n>=5000000000 and size.get(t) and size[t]<=1000000000 and n>=40*size[t]}
saved={r['taxon'] for r in csv.DictReader(open('species.tsv'),delimiter='\t') if r['screen']=='1'}
first['agree']=broad==saved
first['difference']=sorted(broad^saved)
rob={}
for sample in dom.parse('../sizes/biosamples-1.txt').getElementsByTagName('BioSample'):
    for node in sample.getElementsByTagName('Id'):
        if node.getAttribute('db_label')=='Sample name': rob[sample.getAttribute('accession')]=node.firstChild.data.lower().partition(' ')[0]
roles={r['sample']:r['exposure'] for r in csv.DictReader(open('rob1-roles.tsv'),delimiter='\t')}
first['exposuresAgree']=len(roles)==16 and roles==rob and Counter(roles.values())=={'flight':8,'ground':8}
Path('index.json').write_text(json.dumps(first,indent=2)+'\n')
