"""Check the documentary record offline. No study sequences, event comparisons or network calls."""

from collections import Counter
import csv
import hashlib
import json
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
data = here.parents[1] / 'datasets' / '304-sources'


def read(name, folder=here):
    with (folder / (name + '.csv')).open(encoding='utf-8-sig', newline='') as stream:
        table = csv.DictReader(stream, strict=True)
        rows = list(table)
        assert rows and len(set(table.fieldnames)) == len(table.fieldnames)
        assert all(None not in row and None not in row.values() for row in rows)
        return rows


requests = {r['id']: r for r in read('requests')}
assert len(requests) == len(read('requests')) == 70
ok = {k: v for k, v in requests.items() if v['status'] == '200'}
assert len(ok) == 59
previous = {r['id']: r for r in read('requests', here.parent / '304-development')}
for name in ['anthropic', 'pond']:
    assert previous[name]['response_sha256'] == ok[name]['response_sha256']
v1, v2 = read('versions')
assert previous['current']['utc'] < v2['released'] < ok['current']['utc']
assert (v1['version'], v2['version'], v1['blocks'], v2['blocks']) == ('1', '2', '13', '14')
assert v2['added_outcome'] == 'Grant in review' and v2['status'] == 'conjecture'
assert v2['sha256'] == '4d44f5a21a92036b6c765694572d1ff17b0ab7fdfe349e9fd33795a42d343cc1'
for v in [v1, v2]:
    assert v['sha256'] == ok[v['request_id']]['response_sha256']
    assert v['canonical_old_blocks_sha256'] == 'beedba322e06636cb119727d6b3fc4f3a17a99983a8865f92868ca7553b741ac'
assets = read('assets')
assert len(assets) == len({r['name'] for r in assets}) == 6
for item in assets:
    assert item['v1'].replace('/v1/', '/v2/') == item['v2']
assert len({r['query'] for r in read('github')}) == 6
assert len(read('access')) == 3 and len(read('web')) == 12
linked = read('literature')
assert Counter(r['request_id'] for r in linked) == dict(publications=8, additional=2, smad4=1,
    target0=8, target1=7, **{'papers-cited': 28, 'long-cited': 16, 'trioref': 43})
controls = read('controls', data)
assert len(controls) == len({r['pmid'] for r in controls}) == 11
assert {r['pmid'] for r in controls} <= {r['identifier'] for r in linked if r['source'] == 'MED'}
assert {r['request_id'] for r in read('resources')} == {'s2','s3','dup-s6','hgsvc','shr','ceph','cic-supp'}
for r in read('resources') + read('schemas'):
    assert r['request_id'] in ok
sheets = [r for r in read('schemas') if r['request_id'] == 'hgsvc']
assert [r['sheet'] for r in sheets] == ['31', '32', '33']
for row in sheets:
    assert row['header'].startswith('Supplementary Table ' + row['sheet'] + '.')
loci = read('cic-locations', data)
assert len(loci) == 6 and all(r['request_id'] in ok for r in loci)
fig, = [r for r in loci if r['assembly'] == 'GRCh38']
model, = [r for r in loci if r['assembly'] == 'hg38']
assert fig['start'] == '55794034' and model['start'] == '55798034'
assert fig['end'] == model['end'] == '55798876'
assert model['locator'] == 'ENST00000455801.1'

if '--cache' in sys.argv:
    cache = here.parents[3] / '.cache' / '304-sources'
    for k, r in ok.items():
        raw = (cache / (k + '.txt')).read_bytes()
        assert len(raw) == int(r['bytes_received_or_header']), k
        assert hashlib.sha256(raw).hexdigest() == r['response_sha256'], k

    def source(k):
        return json.loads((cache / (k + '.txt')).read_bytes())

    record, = [r for r in source('index')['conjectures'] if r['id'] == '304']
    assert record['is_work_active'] and record['current_version'] == 2
    assert record['versions'][-1]['date'] == v2['released']
    assert str(source('index')['revision']) == v2['index_revision']
    assert source('anthropic-v2')['body']['blocks'][1:] == source('anthropic')['body']['blocks']
    assert source('anthropic-v2')['body']['blocks'][0]['markdown'] == '**Grant in review**'
    for v in [v1, v2]:
        obj = source(v['request_id'])
        assert [x['path'] for x in obj['files']] == [a['v' + v['version']] for a in assets]
        blocks = [b for b in obj['body']['blocks'] if b['id'] != 'outcome']
        raw = json.dumps(blocks, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()
        assert hashlib.sha256(raw).hexdigest() == v['canonical_old_blocks_sha256']
    assert all(r['archive'].rsplit('/', 1)[1] in (cache / 'hgManifest.txt').read_text() for r in sheets)
    named, = [r for r in source('linux-track1')['wgEncodeGencodePseudoGeneV44'] if r['name2'] == 'CICP12']
    assert (named['name'], named['txStart'] + 1, named['txEnd']) == (model['locator'], int(model['start']), int(model['end']))
    for locus in [r for r in loci if r['request_id'] == 'gene-cic']:
        history = source('gene-cic')['result']['100420224']['locationhist']
        entry, = [r for r in history if r['assemblyaccver'] == locus['assembly'] and r['annotationrelease'] == 'RS_2026_11']
        assert (entry['chrstart'] + 1, entry['chrstop'] + 1) == (int(locus['start']), int(locus['end']))
    print('59 local source responses verified against recorded lengths and SHA-256 digests.')

print('304 source record verified. Two dossier versions, 11 study leads, six interval records and five table descriptions.')
