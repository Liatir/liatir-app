"""Verify the frozen documentary evidence offline. No sequence input or analysis."""

import csv
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
root = here.parents[1]
db = root / 'datasets' / here.name


def read(path):
    with path.open(encoding='utf-8-sig', newline='') as source:
        reader = csv.DictReader(source, strict=True)
        headers = reader.fieldnames
        assert headers and len(headers) == len(set(headers)), path
        rows = list(reader)
        assert rows and all(None not in row and None not in row.values() for row in rows), path
        return rows


for folder in (db, here):
    for path in folder.glob('*.csv'):
        read(path)

cases = {'304', '252', '279'}
sources = read(here / 'sources.csv')
catalog = {row['id']: row for row in read(root / 'datasets/catalog.csv')}
requests = read(here / 'requests.csv')
assert {s['id'] for s in sources} == cases
for s in sources:
    key = s['id']
    assert catalog[key]['page_sha256'] == s['sha256']
    assert {q['response_sha256'] for q in requests if q['id'] == 'v' + key} == {s['sha256']}
assert all(q['method'] == 'GET' for q in requests)
assert not any(urlsplit(q['url']).path.endswith(('.vcf.gz','.fna.gz','.fastq.gz','.bam','.cram','.bcf','.fa'))
               for q in requests)
assert len(read(here / 'trees.csv')) == 21
assert all(q['truncated'] == 'false' for q in read(here / 'trees.csv'))
ids = {r['id'] for r in requests}
results = Counter(r['id'] for r in read(here / 'literature.csv'))
for query in read(here / 'queries.csv'):
    assert query['id'] in ids and int(query['retained']) == results[query['id']]
assert len(read(here / 'citations.csv')) == 410

mentions = read(db / 'mentions.csv')
accessions = {(r['id'], r['accession']) for r in mentions}
assert Counter(k for k, _ in accessions) == {'304':112,'252':67,'279':8}
builds = {(k,a) for k,a in accessions if a.startswith(('GCA_', 'GCF_'))}
resolved = {(r['query'],r['accession']) for r in read(db / 'assemblies.csv')}
older = {('304',r['assemblyaccession']) for r in read(db / 'revisions.csv')}
assert len(builds) == 117 and resolved.isdisjoint(older) and builds == resolved | older
assert len({r['accession'] for r in mentions if r['id']=='304' and r['block']=='dat4'}) == 96
manifest = read(db / 'vienna-manifest.csv')
svan = [r for r in manifest if '/svan-annotation/' in r['path']]
assert len(svan)==2 and sum(int(r['bytes']) for r in svan)==43279374
assert all(len(r['md5'])==32 for r in svan)
for project, count in [('PRJNA1197453',152), ('PRJNA1336807',4), ('PRJNA813723',6), ('PRJNA795390',5)]:
    rows = read(db / (project + '.csv'))
    assert {r['study_accession'] for r in rows} == {project}
    assert len(rows) == len({r['run_accession'] for r in rows}) == count
for species, count in [('Jaculus jaculus',2), ('Manis javanica',4),
                       ('Caldimonas tepidiphila',1), ('Flavobacterium saccharophilum',1)]:
    samples = {r['sample'] for r in read(db / 'alternates.csv') if r['query']==species}
    assert 'NA' not in samples and len(samples)==count
model = read(db / 'model.csv')
assert len(model)==5 and {r['gene'] for r in model}=={'118970805'}
protein = read(db / 'uni.csv')[0]
assert protein['Entry']=='A0A1M7MKD6' and 'WP_072976126.1' in protein['RefSeq']
assert 'PF05049' in protein['Pfam'] and 'IPR051515' in protein['InterPro']
assert [int(r['records']) for r in read(db / 'uni-counts.csv')] == [54,0,531,0]
print('Checked three source versions, search records, 117 assembly IDs and case-specific metadata.')
