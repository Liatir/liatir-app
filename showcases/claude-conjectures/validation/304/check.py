"""Check the frozen #304 metadata locally. No network or biological input."""

import csv
from collections import Counter
from pathlib import Path

here = Path(__file__).resolve().parent
db = here.parents[1] / 'datasets' / '304'
prior = db.parent / 'three-2026-12-20'


def read(path):
    with path.open(encoding='utf-8-sig', newline='') as source:
        reader = csv.DictReader(source, strict=True)
        headers = reader.fieldnames
        assert headers and len(headers) == len(set(headers)), path
        rows = list(reader)
        assert rows and all(None not in row and all(row.values()) for row in rows), path
        return rows


for directory in (db, here):
    for path in directory.glob('*.csv'):
        read(path)

requests = read(here / 'requests.csv')
sources = read(here.parent / prior.name / 'sources.csv')
expected = next(r['sha256'] for r in sources if r['id'] == '304')
versions = [r for r in requests if r['id'] == 'v304']
assert {r['utc'][:10] for r in versions} == {'2026-12-20', '2026-12-21'}
assert all(r['response_sha256'] == expected for r in versions)
assert all(r['method'] == 'HEAD' for r in requests if '.vcf.gz' in r['url'])
assert len([r for r in requests if r['method'] == 'HEAD']) == 2
assert len([r for r in requests if r['status'] != '200']) == 12
counts = Counter(r['query'] for r in read(here / 'literature.csv'))
for row in read(here / 'queries.csv'):
    assert counts[row['key']] == int(row['returned']) == int(row['total'])
assert sum(counts.values()) == 128
assert len({r['accession'] for r in read(here / 'literature.csv')}) == 125
citing = read(here / 'citations.csv')
counts = Counter(r['parent'] for r in citing)
assert len(citing) == 151 and all(counts[r['parent']] == int(r['total']) for r in citing)
assert all(int(r['extracted_characters']) > 0 for r in read(here / 'supplements.csv'))
assert all(r['truncated'] == 'False' for f in ('trees.csv', 'recheck-trees.csv') for r in read(here / f))

register = read(db / 'register.csv')
mentions = {r['accession'] for r in read(prior / 'mentions.csv') if r['id'] == '304'}
assert len(register) == len(mentions) == 112
assert {r['accession'] for r in register if r['partition'] == 'source'} == mentions
current = {r['accession'] for r in read(prior / 'assemblies.csv') if r['query'] == '304'}
older = {r['assemblyaccession'] for r in read(prior / 'revisions.csv')}
assert len(current) == 94 and len(older) == 4
assert current | older == {r['accession'] for r in register if r['type'] == 'assembly'}
assert sum('dat4' in r['source_blocks'] for r in register) == 96
assert read(db / 'rhesus.csv')[0]['refseq_accession'] in mentions

runs = read(db / 'source-runs.csv')
ena = {r['run_accession']: r for r in runs}
assert len(ena) == len(runs) == 360
assert len({r['fastq_md5'] for r in runs if r['fastq_md5'] != 'NA'}) == 360
samples = {r['sample_accession'] for r in runs}
assert samples == {r['sample'] for r in read(db / 'biosamples.csv')}
assert len(samples) == len({r['experiment_accession'] for r in runs}) == 358
assert Counter(r['library_strategy'] for r in runs) == {'WGS': 152, 'RNA-Seq': 199, 'ChIP-Seq': 9}
studies = read(db / 'studies.csv')
assert len(studies) == 11
assert Counter(r['study_accession'] for r in runs) == {s['project']: int(s['runs']) for s in studies}
for study in studies:
    group = [r for r in runs if r['study_accession'] == study['project']]
    assert {r['secondary_study_accession'] for r in group} == {study['study']}
    assert len({r['sample_accession'] for r in group}) == int(study['biosamples'])
    assert set(study['source_keys'].split('|')) <= mentions

runinfo = set()
primary = []
for name in ('sra', 'sra-recovery', 'ncbi-runs', 'esummary'):
    for row in read(db / (name + '.csv')):
        key = row.get('Run', row.get('run'))
        record = ena[key]
        if name in ('sra', 'esummary'):
            primary.append(key)
        for tag, field in [('Experiment', 'experiment_accession'), ('BioSample', 'sample_accession'),
                           ('BioProject', 'study_accession')]:
            assert row.get(tag, row.get(tag.lower().removeprefix('bio'))) == record[field], key
        if name != 'esummary':
            runinfo.add(key)
            assert row['bases'] == record['base_count']
            assert row['LibraryStrategy'] == record['library_strategy']
assert len(runinfo) == 200 and sorted(primary) == sorted(ena)

overlap = read(db / 'overlap.csv')
total = next(r for r in overlap if r['hprc_source'] == 'all')
for column, expected in [('index_rows', 466), ('reference_labels', 2), ('paired_sample_labels', 232),
                         ('exact_vienna_matches', 42), ('without_exact_match', 190)]:
    assert int(total[column]) == expected == sum(int(r[column]) for r in overlap if r != total)
assert all(r['vienna_labels'] == '1019' for r in overlap)
manifest = {r['path']: r for r in read(prior / 'vienna-manifest.csv')}
files = read(db / 'eligibility-files.csv')
for item in files:
    assert item['status'] == '200' and item['bytes'] == item['header_size']
    assert all(item[k] == manifest[item['path']][k] for k in ('md5', 'bytes'))
assert len(files) == 2 and sum(int(r['bytes']) for r in files) == 43_279_374
print('304 metadata checks passed. 112 source identifiers, 360 runs, 42 label matches, 43,279,374 advertised bytes.')
