"""Verify the stored structural evidence without reading any study inputs."""

import csv
import hashlib
import json
from pathlib import Path

here = Path(__file__).resolve().parent
study = here.parents[1] / 'structure' / '304'


def load(name):
    return json.loads((here / name).read_text(encoding='utf8'))


def digest(path):
    return hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest()


def read(name):
    with (here / name).open(encoding='utf8', newline='') as stream:
        return list(csv.DictReader(stream, strict=True))


env = load('environment.json')
assert digest(here / 'lock.md') == env['lock_sha256'] == '952018f8a7c14b0dad2d78fa7706d9c75866dd58e7cb5cff2a7ce8516980167d'
assert env['binary_sha256'] == load('../304-pilot/environment.json')['binary_sha256']
for name, value in env['sources_sha256'].items():
    assert digest(study / name) == value, name
graph = json.loads((study / 'pipeline.json').read_text(encoding='utf8'))
assert graph['nodes'][0]['data']['stepId'] == 'plugin:' + env['plugin_id']
manifest = load('plugin-manifest.json')
refs = {r['key']: r for r in read('references.csv')}
assert len(refs) == 8
assert set(manifest['inputSchema']) == set(refs) | {'mode', 'annotations'}
assert set(manifest['outputSchema']) == {'summary', 'resources'}
assert manifest['version'] == env['plugin_version'] == '1.0.0'
assert len(read('search-hits.csv')) == 57
runs = load('runs.json')
cases = {r['case']: r for r in runs}
assert len(cases) == len({r['resultId'] for r in runs}) == len({r['stepRunId'] for r in runs}) == 5
for name, reason in [('reject-row', 'Masked input rejected'), ('reject-pin', 'Input identity mismatch')]:
    r = cases[name]
    assert r['exit'] == 1 and r['status'] == 'error' and r['message'] == '[liatir] ' + reason
    assert 'countsSha256' not in r

groups = ['multi', 'single', 'reference']
for name in ['positive', 'structure', 'replay']:
    r = cases[name]
    assert r['exit'] == 0 and r['status'] == 'done' and r['pluginVersion'] == env['plugin_version']
    assert r['parentLogEntries'] == r['stepLogEntries'] == r['cliStderrBytes'] == 0
    assert r['jobIds'] and r['durationMs'] >= r['pluginMs'] > 0
    path = here / (name + '.json')
    assert digest(path) == r['countsSha256']
    assert not any(t in path.read_bytes() for t in (b'PRIVATE304TEST', b'SYNTHETIC304_'))
    doc = load(path)
    assert doc['mode'] == ('fixture' if name == 'positive' else 'vienna')
    for key in groups:
        c = doc[key]
        assert all(type(v) is int and 0 <= v <= c['records'] for v in c.values())
        assert c['twoJunctions'] <= c['strictJunction'] <= min(c['anchorValid'], c['usableModel'])
        assert c['nearZeroGap'] + c['positiveGap'] + c['negativeGap'] == c['reciprocal']
        assert c['oneAluArm'] + c['twoAluArms'] <= c['sameTranscriptAlu'] <= c['parentAluPair']
        assert c['localAluWithUnsharedGroup'] <= c['localAluPass'] <= c['twoAluArms']
        assert max(c['twoAluArms'], c['twoBroadArms']) <= c['eitherPair'] <= c['strictJunction']

test = load('positive.json')
assert test['total'] == 9 and test['consistent'] == 1
for key, n in dict(records=7, reciprocal=7, nearZeroGap=7, duplicated=1, shortJunction=5,
                   strictJunction=4, twoJunctions=4, otherGeneWord=1, pseudogeneWord=1,
                   twoAluArms=4, twoBroadArms=4, localAluPass=1, localAluWithUnsharedGroup=0).items():
    assert test['multi'][key] == n, key
assert test['single']['oneAluArm'] == test['reference']['twoAluArms'] == 1
assert test['reference']['localAluPass'] == 0
for key in ['workspaceId', 'pipelineId']:
    assert cases['structure'][key] != cases['replay'][key]
assert (here / 'structure.json').read_bytes() == (here / 'replay.json').read_bytes()
live = load('structure.json')
assert live['total'] == 161332 and live['consistent'] == 23
assert live['modelCount'] == live['usableCount'] == 2517 and live['references'] == 252835
assert live['files']['annotations'] == load('../304-pilot/inventory.json')['files']['table']
pins = (study / 'plugin/src/pins.js').read_text(encoding='utf8')
assert json.loads(pins.split('=', 1)[1].strip().rstrip(';')) == {k: v['sha256'] for k, v in live['files'].items()}
seen = set()
for row in read('transfer.csv'):
    key = row['key']
    if row['exit'] != '0':
        assert row['integrity'] == 'failed' and key == 'models'
        continue
    seen.add(key)
    assert live['files'][key] == {'bytes': int(row['bytes']), 'sha256': row['sha256']}
    if key == 'blocks':
        assert row['integrity'] == 'local' and refs[key]['md5'] == 'NA'
    else:
        assert row['integrity'] == 'matched' and refs[key]['md5'] == row['md5']
assert seen == set(refs)
assert sum(live['files'][k]['bytes'] for k in refs) == 339677301
for key, counts in dict(records=[76, 127, 89], positions=[76, 125, 89], strictJunction=[60, 21, 0],
                        twoJunctions=[53, 19, 0], sameTranscriptAlu=[12, 4, 0], twoAluArms=[1, 1, 0],
                        eitherPair=[1, 1, 0], eitherPairAndSpecific=[1, 1, 0], eitherPairAndClearMap=[1, 1, 0],
                        localAluPass=[1, 0, 0], localAluWithUnsharedGroup=[0, 0, 0],
                        allSupportedIsoformsAlu=[0, 0, 0]).items():
    assert [live[g][key] for g in groups] == counts, key
print('304 structure verified. Two rejected controls, artificial counts, pinned inputs and identical recorded screens.')
