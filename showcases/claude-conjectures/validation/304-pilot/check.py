"""Verify the frozen public aggregate reports offline. Never open study inputs."""

import csv
import hashlib
import json
from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parents[1]
source = root / 'pilot' / '304'


def load(name):
    return json.loads((here / name).read_text(encoding='utf8'))


def rows(path):
    with path.open(encoding='utf8', newline='') as stream:
        return list(csv.DictReader(stream, strict=True))


env = load('environment.json')
for name, expected in env['sources_sha256'].items():
    raw = (source / name).read_bytes().replace(b'\r\n', b'\n')
    assert hashlib.sha256(raw).hexdigest() == expected, name

manifest = load('plugin-manifest.json')
assert manifest['version'] == env['plugin_version'] == '1.0.1'
assert set(manifest['inputSchema']) == {'mode', 'annotations', 'index'}
assert set(manifest['outputSchema']) == {'summary', 'resources'}
runs = load('runs.json')
assert len(runs) == len({r['resultId'] for r in runs}) == len({r['stepRunId'] for r in runs}) == 8
cases = {r['case']: r for r in runs}
for name, reason in [('control-reject-row', 'Masked input rejected'), ('control-reject-pin', 'Input length mismatch')]:
    r = cases[name]
    assert r['exit'] == 1 and r['status'] == 'error' and r['message'] == '[liatir] ' + reason
    assert 'countsSha256' not in r

for name in ['control-positive', 'inventory', 'replay']:
    r = cases[name]
    assert r['exit'] == 0 and r['status'] == 'done' and r['pluginVersion'] == '1.0.1'
    assert r['parentLogEntries'] == r['stepLogEntries'] == r['cliStderrBytes'] == 0
    assert r['jobIds'] and r['durationMs'] >= r['pluginMs'] > 0
    raw = (here / (name + '.json')).read_bytes().replace(b'\r\n', b'\n')
    assert hashlib.sha256(raw).hexdigest() == r['countsSha256']
    assert not any(token in raw for token in [b'PRIVATE_TEST_', b'SYNTHETIC', b'GROUP_TEST_'])
    doc = load(name + '.json')
    for key in ['combined', 'insertions', 'deletions']:
        c = doc[key]
        assert c['records'] == c['oneHit'] + c['multiHit'] + c['hitsUnavailable']
        assert c['records'] == c['pass'] + c['unfiltered'] + c['otherFilter']
        for view in [c, c['multiHitNamed'], c['multiHitLiteral'], c['multiHitPass']]:
            assert view['records'] == view['positions'] + view['repeatedPositions']
            sizes = view['parentsByNumberOfSites']
            assert sum(sizes.values()) == view['parentLabels']
            assert sum(int(k) * n for k, n in sizes.items()) == view['siteParentPairs']

test = load('control-positive.json')
assert test['mode'] == 'fixture' and test['records'] == 8
c = test['combined']
for key, n in dict(records=7, positions=6, parentLabels=3, siteParentPairs=4, oneHit=2,
                   multiHit=4, hitsUnavailable=1, missingParent=1, ambiguousParent=1,
                   literalAvailable=5, multiAllelic=1, otherFilter=1, unfiltered=1).items():
    assert c[key] == n
assert c['multiHitPass']['records'] == 2 and c['multiHitPass']['positions'] == 1

assert cases['inventory']['workspaceId'] != cases['replay']['workspaceId']
assert cases['inventory']['pipelineId'] != cases['replay']['pipelineId']
assert (here / 'inventory.json').read_bytes() == (here / 'replay.json').read_bytes()
live = load('inventory.json')
assert live['mode'] == 'vienna' and live['records'] == 161332 and live['columns'] == 8
assert live['indexedContigs'] == live['checkedIndexCounts'] == 23
assert live['chm13Chr1Length'] and not live['grch38ReferenceTag']
assert live['observed'] == live['declared'] == ['ITYPE_N', 'DTYPE_N', 'SRC_GENE', 'NB_EXONS']
assert live['dual'] == live['complexPsd'] == 0
assert live['insertions']['records'] == 203 and live['deletions']['records'] == 89
assert live['combined']['oneHit'] == 216 and live['combined']['records'] == 292
assert live['deletions']['multiHit'] == 0 and live['insertions']['repeatedPositions'] == 2
panel = live['insertions']['multiHitPass']
assert panel['records'] == panel['positions'] == 76
assert panel['parentLabels'] == 73 and panel['parentsByNumberOfSites'] == {'1': 70, '2': 3}
transfers = rows(here / 'transfer.csv')
pinned = rows(root / 'datasets/304/eligibility-files.csv')
assert len(transfers) == len(pinned) == 2
for label, t, p in zip(('table', 'index'), transfers, pinned):
    assert t['url'].endswith('/' + p['path']) and t['status'] == '200'
    assert live['files'][label]['bytes'] == int(t['transport_bytes']) == int(p['bytes'])
    assert p['md5'] in (source / 'plugin/src/inventory.js').read_text(encoding='utf8')
print('304 pilot verified. Two rejected controls, expected artificial counts and identical recorded inventories.')
