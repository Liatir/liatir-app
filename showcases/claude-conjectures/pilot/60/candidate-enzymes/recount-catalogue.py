"""Recheck whole-set counts by a separate parser and full sequence equality."""
from pathlib import Path
from collections import defaultdict
import pysam
import csv
import json
import subprocess as sp

report=json.loads(Path('catalogue.json').read_text())
for name,item in report['releases'].items():
    source=Path('../sources')
    u=item['uniprot']
    rows=(source/'panel-links'/(u+'-1.txt')).read_text().splitlines()[1:]
    links=set(r.split('\t')[0] for r in rows if r.split('\t')[2])
    byseq=defaultdict(set)
    with pysam.FastxFile(str(source/'mapping'/(u+'-1.txt'))) as stream:
        for s in stream:
            acc=s.name.split('|')[1]
            if acc in links: byseq[s.sequence.rstrip('*')].add(acc)
    with pysam.FastxFile('../refseq/'+item['refseq']+'_protein.faa.gz') as stream:
        found={s.name:byseq.get(s.sequence.rstrip('*'),set()) for s in stream}
    table={r['protein']:set(filter(None,r['linked'].split(','))) for r in csv.DictReader(open(name+'.tsv'),delimiter='\t')}
    if table!=found or item['exact_links']!=sum(bool(v) for v in found.values()): raise ValueError(name)
with pysam.FastxFile('../sources/mapping/controls-1.txt') as reader:
    expected={s.name:s.sequence for s in reader if s.name.startswith('BAI')}
with pysam.FastxFile('Tetrahymena_thermophila_protein_v6.fasta') as reader:
    pairs=[(s.name,s.sequence.rstrip('*')) for s in reader]
for k,seq in expected.items():
    exact=sorted(n for n,v in pairs if v==seq)
    if exact!=sorted(report['TGD_v6']['matches'][k]['exact']): raise ValueError(k)
report['independent']=True
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
