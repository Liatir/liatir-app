"""Control-only acquisition. Use distinct scratch directories for the two panels."""
import concurrent.futures
import json
from pathlib import Path
import runpy

lib=runpy.run_path('archive.py')
panels={'worm-files':('SRR21641101','SRR27483171'), 'ciliate-files':('ERR6548140','SRR15687574','ERR15934781')}
stage=Path.cwd().name
jobs=panels[stage]
if stage=='ciliate-files':
    lock=json.loads(Path('../pairs/index.json').read_text())
    if not all(lock[k]['pass_mixture'] for k in ('tet','para','bleph')): raise ValueError('control failure')
out={}
if stage=='worm-files':
    out['CEW1']=lib['assembly']('CEW1','reference-pairs','GCA_013425905.1_ASM1342590v1')
def fetch(accession):
    return accession,lib['fastq'](accession,16 if accession=='ERR6548140' else 8)
with concurrent.futures.ThreadPoolExecutor(len(jobs)) as pool:
    out.update(pool.map(fetch,jobs))
Path('index.json').write_text(json.dumps(out,indent=2)+'\n')
