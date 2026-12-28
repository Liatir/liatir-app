"""Independently regroup vouchers, deduplicate identical file receipts and recount the funnel."""
import csv
import json
import sqlite3
from pathlib import Path
from collections import defaultdict

root=Path('../sources')
db=sqlite3.connect(':memory:')
db.execute('create table records(tax text,label text,n integer,depth int,complete int,primary key(tax,label))')
entries={}
with open('register.tsv') as f:
    for r in csv.DictReader(f,delimiter='\t'):
        db.execute('insert into records values(?,?,?,?,?)',(r['taxon'],r['label'],int(r['bases']),float(r['nominalDepth'])>=20,not r['filters']))
        for key in r['runs'].split(','):entries[key]=(r['taxon'],r['label'])
files=defaultdict(dict)
for i in range(4):
    with open(root/'specimens'/f'tissue-{i}-1.txt') as f:
        for r in csv.DictReader(f,delimiter='\t'):
            key=r['run_accession']
            if key in entries:
                assert entries[key]==(r['tax_id'],r['specimen_voucher'] or r['isolate'] or r['sample_accession'])
    with open(root/'screen'/f'pacbio-{i}-1.txt') as f:
        for r in csv.DictReader(f,delimiter='\t'):
            k=r['run_accession']
            if k in entries:files[entries[k]][r['fastq_md5'] or k]=int(r['base_count'])
for tax,label,n in db.execute('select tax,label,n from records'):
    assert sum(files[tax,label].values())==n
report=json.loads(Path('index.json').read_text())
counts=db.execute('select count(distinct tax),count(*),sum(depth),sum(complete) from records').fetchone()
assert counts==tuple(report[k] for k in ('species','labels','at_depth','with_fields'))
for key,column in [('two_depth','depth'),('two_fields','complete')]:
    hits=[r[0] for r in db.execute(f'select tax from records group by tax having sum({column})>1 order by tax')]
    assert len(hits)==report[key]
    if column=='complete':assert hits==report['review']
report['independent']=True
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
