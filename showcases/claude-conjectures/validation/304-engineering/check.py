"""Verify aggregate evidence only. No generator, study data or biological runner."""

import hashlib
import json
from pathlib import Path

here = Path(__file__).resolve().parent
study = here.parents[1] / 'benchmark' / '304'


def load(path):
    return json.loads((here / path).read_text(encoding='utf8'))


def digest(path):
    return hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest()


env = load('environment.json')
assert digest(here / 'lock.md') == env['lock_sha256'] == '35ed577828f25dc6774fbcb107256972f4bcd7b294fc8d40cf4e157a05f08e37'
assert env['binary_sha256'] == load('../304-structure/environment.json')['binary_sha256']
for name, value in env['sources_sha256'].items():
    assert digest(study / name) == value, name
graph = json.loads((study / 'pipeline.json').read_text(encoding='utf8'))
assert env['plugin_id'] == '92cd2c12-e367-4cab-a2ed-3008623f7c94'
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
    scale = 1 if name == 'smoke' else 8
    assert doc['mode'] == ('smoke' if name == 'smoke' else 'full')
    assert doc['frozenControl'] and doc['templates'] == 6 * scale
    assert doc['presentations'] == doc['orientationPairs'] * 2 == 96 * scale
    assert doc['assignedCountChecks'] == 28 * scale
    assert len(doc['conditions']) == 8
    for condition, summary in doc['conditions'].items():
        assert len(summary['byClass']) == 6
        assert summary['all']['templates'] == 6 * scale
        assert summary['paired']['templates'] == 2 * scale
        for group in summary['byClass'].values():
            assert group['templates'] == scale
            assert group['incorrectAssignment'] == 0
        for branch in ['exact', 'gapped']:
            if condition == 'unchanged':
                assert summary['all'][branch]['correct'] == 6 * scale
            assert summary['all'][branch]['falseOrigin'] == 0
            assert summary['paired'][branch]['correct'] + summary[branch]['lost'] == 2 * scale
            if condition == 'gap':
                assert 'stress' not in summary[branch]
                continue
            assert summary[branch]['stress']['scoring'] == 0
            if condition != 'unchanged':
                assert summary[branch]['mixture']['scoring'] == 0

# Confirm that the published tables describe the locked aggregate export.
assert digest(here / 'panel.json') == '4f22d7057cf0d52a0201b366b068f31f92211393c327fdc5f83fc1842f26b47f'
panel = load('panel.json')
overall = panel['overall']
assert [overall[k] for k in ('rawExact', 'assigned', 'multiGenomic', 'carriedBlock', 'ties')] == [304, 192, 64, 64, 64]
assert overall['exact']['accepted'] == 176 and overall['gapped']['accepted'] == 192
expected = dict(unchanged=0, dispersed=3.75, central=3.75, boundary=3.75,
                mirrored=-3.75, balanced=0, other=0, gap=None)
assert set(panel['conditions']) == set(expected)
for name, truth in expected.items():
    c = panel['conditions'][name]
    lost = 8 if name in ('boundary', 'gap') else 0
    assert c['exact']['lost'] == lost and c['gapped']['lost'] == 0
    assert c['exact']['gained'] == c['gapped']['gained'] == 0
    assert c['paired']['exactJunction'] == 16 - lost and c['paired']['gappedJunction'] == 16
    for kind, group in c['byClass'].items():
        assert group['exact'] == group['strictWithMappedArms']
        assert group['exact']['correct'] == (8 - lost if kind == 'partial' else 8)
        assert group['gapped']['correct'] == 8
    for kind, label in [('genomic', 'multiGenomic'), ('block', 'carriedBlock'), ('tie', 'ties')]:
        assert c['byClass'][kind][label] == 8
    if truth is not None:
        for branch in ('exact', 'gapped'):
            row = c[branch]['stress']
            assert row['truth'] == truth and row['subset'] == row['measured']
            assert row['measured'] == (2.5 if name == 'boundary' and branch == 'exact' else truth)

boundary = panel['conditions']['boundary']
assert boundary['exact']['stress']['selection'] == -1.25
for branch, retained, value in [('exact', 24, 0.833333333), ('gapped', 32, 1.875)]:
    mix = boundary[branch]['mixture']
    assert mix['presentations'] == 32 and mix['retained'] == retained
    assert mix['truth'] == 1.875 and mix['subset'] == mix['measured'] == value
print('304 engineering evidence verified. Five run records, two expected failures, identical full exports.')
