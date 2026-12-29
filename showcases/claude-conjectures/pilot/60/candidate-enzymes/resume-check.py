"""Replay the interrupted prefix and force the next request to time out without network use."""
import json
import os
from pathlib import Path
import runpy
import urllib.error
from unittest.mock import patch

home=Path.cwd()
for p in ('access','v6-044'):(home/p).symlink_to(home.parent/p)
(home/'interrupted.tar.gz').symlink_to(home.parent/'exports/v6-045.tar.gz')
fixture=home/'v6-045'
fixture.mkdir()
os.chdir(fixture)
with patch('urllib.request.urlopen',side_effect=urllib.error.URLError(TimeoutError('timed out'))) as attempt:
    runpy.run_path(str(home/'serial.py'))
    assert attempt.call_count==1
runpy.run_path(str(home/'recount-serial.py'))
r=json.loads(Path('index.json').read_text())
assert not r['complete'] and r['independent'] and not Path('checked').exists()
assert 'timed out' in r['stop'] and r['states']['interrupted']==1
assert r['replayed']==r['end']-r['start']-1
assert json.loads(Path('entries.json').read_text())[-1]['http']==0
(home/'index.json').write_text(json.dumps(dict(prefix=r['replayed'],independent=True,
    timeout_saved=True,no_network=True,can_advance=False),indent=2)+'\n')
