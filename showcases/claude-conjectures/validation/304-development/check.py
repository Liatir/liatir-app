"""Verify aggregate evidence only. No generator, study data or biological runner."""

import csv
import itertools
import hashlib
import json
from pathlib import Path

here = Path(__file__).resolve().parent
study = here.parents[1] / 'benchmark' / '304-development'


def load(path):
    return json.loads((here / path).read_text(encoding='utf8'))


def digest(path):
    return hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest()


env = load('environment.json')
assert digest(here / 'lock.md') == env['lock_sha256'] == '10687d8e07fa63ac664cab1665a34c3f20ae7e8729f8fc1df88639b3177c9c12'
assert env['binary_sha256'] == load('../304-structure/environment.json')['binary_sha256']
assert env['plugin_bundle_sha256'] == '0e65d6554eed1b186fad3e694898dab8356c18163de309b9727ec5e3915adb4e'
for name, value in env['inherited_sources'].items():
    assert digest(study.parent / '304' / name) == value
for name, value in env['sources_sha256'].items():
    assert digest(study / name) == value, name
graph = json.loads((study / 'pipeline.json').read_text(encoding='utf8'))
assert env['plugin_id'] == '076eb09a-41bb-4142-8f90-1fc1510de19c'
assert graph['nodes'][0]['data']['stepId'] == 'plugin:' + env['plugin_id']
manifest = load('plugin-manifest.json')
assert manifest['version'] == env['plugin_version'] == '1.0.0'
assert set(manifest['inputSchema']) == set(load('../304-structure/positive.json')['files']) | {'mode'}
assert set(manifest['outputSchema']) == {'summary', 'resources'}
runs = load('runs.json')
cases = {r['case']: r for r in runs}
assert len(cases) == len({r['resultId'] for r in runs}) == len({r['stepRunId'] for r in runs}) == 5
for r in runs:
    assert r['stepEntityId'] == graph['nodes'][0]['data']['stepId']
    assert r['outputLabels'] == ([] if r['exit'] else ['Local measurement', 'Masked counts'])
    assert r['pluginVersion'] == env['plugin_version']
for name in ['broken-input', 'broken-key']:
    r = cases[name]
    assert r['exit'] == 1 and r['status'] == 'error' and r['message'] == '[liatir] Artificial panel rejected'
    assert 'countsSha256' not in r

for key in ['workspaceId', 'pipelineId']:
    assert cases['panel'][key] != cases['replay'][key]
assert (here / 'panel.json').read_bytes() == (here / 'replay.json').read_bytes()
for name in ['smoke', 'panel', 'replay']:
    r = cases[name]
    assert r['exit'] == 0 and r['status'] == 'done' and r['pluginVersion'] == env['plugin_version']
    assert r['parentLogEntries'] == r['stepLogEntries'] == r['cliStderrBytes'] == 0
    assert 0 < r['peakPluginRssKiB'] <= 8 * 1024 * 1024
    assert r['jobIds'] and r['durationMs'] >= r['pluginMs'] > 0
    path = here / (name + '.json')
    assert digest(path) == r['countsSha256']
    assert not any(t in path.read_bytes() for t in (b'PRIVATE304TEST', b'SYNTHETIC304_', b'PRIVATE304CANARY'))
    doc = load(path)
    n = 2 if name == 'smoke' else 12
    assert doc['mode'] == ('smoke' if n == 2 else 'full')
    assert doc['families'] == n and doc['frozenControl']
    assert doc['presentations'] == 2 * doc['orientationPairs'] == 264 * n
    assert doc['countChecks'] == 248 * n
    for branch in ('exact', 'tolerant'):
        assert doc['unchanged'][branch]['correct'] == 4 * n
    assert set(doc['controls']) == {'genomic', 'fragment', 'tie', 'near', 'block', 'isolated', 'eroded', 'displaced'}
    for key, group in doc['controls'].items():
        assert sum(group['statuses'].values()) == n
        for branch in ('exact', 'tolerant'):
            call = group[branch]
            assert call['correct'] == (0 if key in ['displaced', 'eroded'] else n)
            assert call['wrongParent'] == (n if key == 'displaced' else 0)
            assert call['accepted'] == (n if key in ['near', 'isolated', 'displaced', 'eroded'] else 0)

    lookup = {(r['direction'], r['load'], r['offset'], r['kind']): r for r in doc['matrix']}
    grid = itertools.product(['ag', 'tc'], [1, 2, 4], [2, 15, 17, 60, 'draw'], ['fixed', 'equal', 'second'])
    assert len(doc['matrix']) == 90 and set(lookup) == set(grid)
    for (direction, load_size, d, kind), row in lookup.items():
        opposite = lookup['tc' if direction == 'ag' else 'ag', load_size, d, kind]
        assert row['n'] == 2 * n
        for branch in ('exact', 'tolerant'):
            b = row[branch]
            assert b['kept'] == b['correct'] == opposite[branch]['kept']
            assert b['partialKept'] == b['partialCorrect'] <= n
            assert b['retained'] == b['measured']
            assert (b['measured'] is None) == (b['kept'] == 0)
            for metric in ('copy', 'pooled'):
                assert row['truth'][metric] == -opposite['truth'][metric]
                if b['kept']:
                    assert b['effects'][metric]['scoring'] == 0
                    assert b['measured'][metric] == -opposite[branch]['measured'][metric]
                else:
                    assert b['effects'][metric] is None
    for key, row in doc['nulls'].items():
        assert row['n'] == 4 * n
        assert row['truth']['copy'] == row['truth']['pooled'] == 0
        assert row['tolerant']['kept'] == 4 * n
        assert row['tolerant']['measured']['copy'] == row['tolerant']['measured']['pooled'] == 0
        assert row['exact']['kept'] == (2 if key == 'balanced' else 3) * n

assert digest(here / 'panel.json') == 'cf0213d9742b6591fd27a8f76ed202f86130d6ed1f7be2ea8f8165869add7d47'
assert load('smoke.json')['publicConstraints'] == doc['publicConstraints']
public = doc['publicConstraints']
assert public['source'] == dict(copies=89, ag=11.4, tc=2.4)
assert public['audit']['single']['copies'] == 569
assert public['audit']['both']['copies'] == 995
assert public['sourceRange'] == [8.9, 9.1]
assert public['maximumMix'] == 1.99 and public['minimumGap'] == 6.91
assert public['maximumAg'] == 4.375 and public['minimumAgGap'] == 6.975
assert public['maximumCommonMix'] == 0.36685
for k, item in public['weight'].items():
    assert not item['compatible']
    a, b = item['equalCopyRange'], item['publishedRange']
    assert a[1] < b[0] or b[1] < a[0]
    assert item['impliedSingleShare'][1] < public['singleCopyShare']
assert public['zeroThreshold'] == [0.037752747, 0.03861236]
assert public['complement'][1]['range'] == [-0.184805288, -0.172631458]
primary = lookup['ag', 2, 2, 'fixed']
other = lookup['ag', 2, 2, 'equal']
assert primary['exact']['kept'] == other['exact']['kept'] == 12
assert primary['exact']['partialKept'] == other['exact']['partialKept'] == 0
assert primary['exact']['effects']['copy']['selection'] == -1.579034392
assert primary['exact']['effects']['pooled']['selection'] == -1.041666667
for metric in ('copy', 'pooled'):
    assert other['exact']['effects'][metric]['selection'] == 0
assert lookup['ag', 2, 2, 'second']['exact']['measured'] is None
assert lookup['ag', 4, 2, 'second']['tolerant']['measured'] is None
assert lookup['ag', 2, 'draw', 'fixed']['exact']['kept'] == 20
for key, sign in [('balanced', 0), ('tcNear', 1), ('agNear', -1)]:
    result = doc['nulls'][key]['exact']['measured']
    assert result['copy'] == sign * 2.105379189 and result['pooled'] == sign * 1.25


def records(name):
    with (here / (name + '.csv')).open(encoding='utf8', newline='') as stream:
        return list(csv.DictReader(stream, strict=True))


requests = {r['id']: r for r in records('requests')}
assert len(requests) == 37
assert requests['pond']['response_sha256'] == requests['pondpin']['response_sha256'] == 'f9aeb9f162d76787cc2b4735c631238afa45926f29c7d82fe5c716ef908bdb19'
assert requests['anthropic']['response_sha256'] == 'abb83f94c422dd34a3e3d05034e0395e9ce9dc8221d8a0d5df99c88639f31a51'
assert len(records('dossier')) == 6
for i, row in enumerate(records('dossier')):
    if row['digest_checked'] == 'True':
        assert requests['svg' + str(i)]['response_sha256'] in row['url']
assert len({r['query'] for r in records('github')}) == 8
assert len(records('trees')) == 7
assert all(r['truncated'] == 'False' for r in records('trees'))
assert len(records('access')) == 3
print('304 development verified. Five runs, identical panels, 90 cells, three balanced tests, eight challenge groups and source ledgers.')
