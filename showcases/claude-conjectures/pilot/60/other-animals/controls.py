"""Control-only acquisition. Use distinct scratch directories for the two panels."""
import concurrent.futures
import json
from pathlib import Path
import runpy

lib=runpy.run_path('archive.py')
panels={'worm-files':('SRR21641101','SRR27483171'), 'ciliate-files':('ERR6548140','SRR15687574','ERR15934781')}
stage=Path.cwd().name.removesuffix('-resume')
resume=Path.cwd().name!=stage
directory=Path('..',stage) if resume else Path('.')
jobs=panels[stage]
if stage=='ciliate-files':
    lock=json.loads(Path('../pairs/index.json').read_text())
    if not all(lock[k]['pass_mixture'] for k in ('tet','para','bleph')): raise ValueError('control failure')
out={}
if stage=='worm-files':
    if resume:
        import hashlib
        item=json.loads((directory/'CEW1.fa.gz.json').read_text())
        if hashlib.sha256((directory/'CEW1.fa.gz').read_bytes()).hexdigest()!=item['sha256']: raise ValueError('CEW1')
        out['CEW1']=item
    else:
        out['CEW1']=lib['assembly']('CEW1','reference-pairs','GCA_013425905.1_ASM1342590v1')
def fetch(accession):
    return accession,lib['fastq'](accession,18 if accession=='ERR6548140' else 5,directory)
with concurrent.futures.ThreadPoolExecutor(len(jobs)) as pool:
    out.update(pool.map(fetch,jobs))
Path('index.json').write_text(json.dumps(out,indent=2)+'\n')
if resume:
    with (directory/'verified.json').open('x') as out_file: json.dump(out,out_file,indent=2)
