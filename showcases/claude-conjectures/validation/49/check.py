"""Check the frozen archive metadata and specimen ledger offline. No sequence input."""

import csv
from collections import Counter, defaultdict
from pathlib import Path

val = Path(__file__).resolve().parent
root = val.parents[1]
db = root / 'datasets' / '49'
sel = val.parent / 'selection-2026-12-19'


def read(path):
    with path.open(encoding='utf-8-sig', newline='') as source:
        rows = csv.DictReader(source, strict=True)
        header = rows.fieldnames
        assert header and len(header) == len(set(header)), path
        values = list(rows)
        assert values and all(None not in row and None not in row.values() for row in values), path
        return values


def run_ids(path):
    return {r['run_accession'] for r in read(db/path)}


def sample_groups(rows):
    groups = defaultdict(set)
    for row in rows:
        groups[row['scientific_name']].add(row['sample_accession'])
    return groups


assemblies = read(sel/'carrier-assemblies.csv')
runs = read(db/'genomic.csv')
biosamples = {r['sample']: r for path in [sel/'carrier-samples.csv', db/'samples.csv'] for r in read(path)}
named = {r['run_accession'] for r in read(db/'source-runs.csv')}
long_reads = {r['run'] for r in read(sel/'carrier-review.csv')}
preps = {r['run_accession']: r for r in read(db/'preparations.csv')}
studies = {r['study_accession'] for r in runs if r['run_accession'] in named}
unknown = {'na','unknown','missing','not applicable','not provided','not collected','not available','not specified','none'}

def match(a,b):
    for field in ('sample','name','tolid','parent'):
        value = biosamples[a].get(field)
        if value and value.lower() not in unknown and value == biosamples[b].get(field):
            return field
    if a == biosamples[b].get('parent') or b == biosamples[a].get('parent'):
        return 'sample-parent'
    return ''

def unique(values):
    return '|'.join(sorted(set(values) - {''})) or 'NA'

def reconcile(row):
    accession, species = row['run_accession'], row['scientific_name']
    sample = row['sample_accession']
    linked = {x['run_accession'] for x in runs
              if x['scientific_name'] == species and match(sample, x['sample_accession'])}
    reference = unique(match(sample, a['sample']) for a in assemblies if a['species'] == species)
    study = row['study_accession'] in studies
    if reference != 'NA':
        role = 'assembly specimen'
    elif linked & named:
        role = 'source specimen'
    elif accession == 'ERR18253411':
        role = 'conditional long-read challenge'
    elif row['library_strategy'] != 'WGS':
        role = 'protocol control only'
    else:
        role = 'short-read lead only'
    return dict(run=accession, species=species, sample=sample, tolid=biosamples[sample]['tolid'],
                strategy=row['library_strategy'], preparation=preps[accession]['protocol_if_short'],
                assembly_match=reference, named=int(accession in named),
                named_same_specimen=unique(linked & named), study_with_named=int(study),
                long_same_specimen=unique(linked & long_reads),
                short_wgs_same_specimen=unique(k for k in linked - long_reads if preps[k]['library_strategy']=='WGS'),
                disposition=role)

screen = sorted(map(reconcile,runs),key=lambda r:(r['species'],r['run']))

for folder in (db, val):
    for path in folder.glob('*.csv'):
        read(path)

assert len(assemblies) == 28 and len({a['species'] for a in assemblies}) == 27
assert len(runs) == len(run_ids('genomic.csv')) == 117
assert len(named) == 28 and len(long_reads) == 37
assert set(preps) == run_ids('genomic.csv') | named
assert len(preps) == 122
assert Counter(r['strategy'] for r in screen) == {'WGS':81, 'Hi-C':29, 'Targeted-Capture':6, 'RAD-Seq':1}
assert [{k:str(v) for k,v in x.items()} for x in screen] == read(db/'screen.csv')
assert Counter(r['disposition'] for r in screen) == {
    'assembly specimen':76, 'source specimen':33, 'short-read lead only':4,
    'protocol control only':3, 'conditional long-read challenge':1,
}
assert {(r['Run'],r['BioSample']) for r in read(db/'sra.csv')} == {
    (r['run_accession'],r['sample_accession']) for r in runs if r['library_strategy']=='WGS'
}
second = read(db/'second-animal.csv')
assert len({r['run'] for r in second}) == 15
assert Counter(r['strategy'] for r in second) == {'WGS':5, 'Hi-C':5, 'Targeted-Capture':5}
for r in second:
    p = preps[r['run']]
    assert r['run'] in named and r['experiment'] == p['experiment_accession']
    assert (r['strategy'],r['selection']) == (p['library_strategy'],p['library_selection'])

paired = [r for r in screen if r['strategy']=='Hi-C' and r['long_same_specimen']!='NA']
assert len(paired) == 21 and len({r['tolid'] for r in paired} - {'NA'}) == 19
assert len({r['tolid'] for r in paired if r['assembly_match']!='NA'}) == 18
assert {r['species'] for r in paired if r['short_wgs_same_specimen']!='NA'} == {'Cosmia trapezina'}
assert not {r['run'] for r in paired} & {r['run'] for r in second}
assert [r['run'] for r in screen if r['disposition'].startswith('conditional')] == ['ERR18253411']

post = read(db/'after-release.csv')
assert len(post) == len(run_ids('after-release.csv')) == 59
assert len(sample_groups(post)) == len({r['sample_accession'] for r in post}) == 52
assert not set(sample_groups(post)) & {r['species'] for r in assemblies}
assert run_ids('after-release.csv') == {r['Run'] for r in read(db/'post-ncbi-day2.csv')}
assert run_ids('siblings.csv') == run_ids('post-related.csv')
assert len(read(db/'siblings.csv')) == 97 and len(run_ids('post-related.csv')) == 73
assert sum(len(samples)>1 for samples in sample_groups(read(db/'post-related.csv')).values()) == 6
recent = read(db/'quarter.csv')
assert len(recent) == 435 and len(sample_groups(recent)) == 363
assert sum(len(samples)>1 for samples in sample_groups(recent).values()) == 12
assert sum(int(x) for r in post for x in r['fastq_bytes'].split(';')) == 452331886143

# Recover storage estimates from file parts, without double-counting shared runs.
sizes = {r['run_accession']: sum(map(int, r['fastq_bytes'].split(';'))) for r in runs}
references = {r['assembly']: int(r['bytes']) for r in read(db/'references.csv')}
assert references['GCA_963662185.1'] + references['GCA_018467065.1'] == 434145682
footman = {'ERR11867197', *(f'ERR1187254{i}' for i in range(6,10))}
assert sum(sizes[k] for k in footman) + references['GCA_963662185.1'] == 36347617341
cosmia = {r['run'] for r in screen if r['tolid']=='ilCosTrap1'}
assert len(cosmia)==10 and sum(sizes[k] for k in cosmia) + references['GCA_905163495.3'] == 111163631202
calibration = set()
for row in paired:
    if row['assembly_match']!='NA':
        calibration.add(row['run'])
        calibration.update(row['long_same_specimen'].split('|'))
assert len(calibration)==40 and sum(sizes[k] for k in calibration) == 1164403367357
assert {'ERR18253411','ERR18257025'}.isdisjoint(calibration)

requests = read(val/'requests.csv')
source = next(r for r in read(sel/'sources.csv') if r['id']=='49')
assert {r['response_sha256'] for r in requests if r['id'] in ('v3','refresh-v3')} == {source['sha256']}
assert all(r['method']=='HEAD' for r in requests if r['url'].endswith('.fna.gz'))
assert {r['url'] for r in requests if r['method']=='HEAD'} == {r['url'] for r in read(db/'references.csv')}
assert all(r['id'] in {q['id'] for q in requests} for r in read(val/'queries.csv')+read(val/'lookups.csv'))
assert not any(r['url'].endswith(('.fastq.gz','.bam','.cram')) for r in requests)
print('Metadata checks passed. 117 runs, 15 source comparisons, 19 paired specimens, one conditional lead.')
