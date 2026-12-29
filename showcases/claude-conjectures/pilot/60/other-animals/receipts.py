"""Receipt audit on this rental. Job equivalents overlap. The invoice is authoritative."""
from pathlib import Path
import json
import re
import csv
import hashlib

def read(p):return json.loads(Path(p).read_text())
def sha(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
basis=1.472+.10*480/720
base=Path('..')
jobs={}
for p in sorted(Path('../records').glob('*.run.json')):
    tag=p.name[:-len('.run.json')]
    if tag==Path.cwd().name:continue
    data=read(p)
    rec=data['run']
    failed=data['status']!=0
    if failed and tag not in ('exact','near'):raise ValueError(tag)
    prefix=p.parent/tag
    ident=Path(str(prefix)+'.sha256')
    binary=ident.read_text().split()[0] if ident.exists() else None
    wall=Path(str(prefix)+'.time')
    timing=wall.read_text() if wall.exists() else ''
    match=re.search(r'Elapsed \(wall clock\).*?\): ([\d:.]+)',timing)
    elapsed=0
    if match:
        for unit in match[1].split(':'):elapsed=elapsed*60+float(unit)
    step=sum(s['durationMs'] for s in rec['steps'])/1000
    if elapsed and elapsed+1<step:raise ValueError(tag)
    disk=Path(str(prefix)+'.disk')
    used=int(disk.read_text().split()[0]) if disk.exists() else None
    archive=Path('../exports')/(tag+'.sha256')
    name=archive.read_text().split()[0] if archive.exists() else None
    if name and not (archive.parent/(tag+'.verified')).exists():raise ValueError('copy '+tag)
    jobs[tag]=dict(run=rec['id'],status=rec['status'],package=binary,plugin_seconds=step,cli_seconds=elapsed or None,
        total_bytes_at_exit=used,equivalent_usd=round((elapsed or step)*basis/3600,6),copy_sha256=name)
with open('runs.tsv','w') as f:
    w=csv.DictWriter(f,fieldnames=['stage',*next(iter(jobs.values())).keys()],delimiter='\t',lineterminator='\n')
    w.writeheader()
    for k,j in jobs.items():w.writerow(dict(stage=k,**j))
assert len(jobs)==len({r['run'] for r in jobs.values()})
dna=read('../measure-assembly/index.json')
mapping=read('../measure-map/index.json')
assert mapping['matched_counts'] and dna['original_seconds']==mapping['original_seconds']
report={'rate':basis,'stages':len(jobs),'record':sha('runs.tsv'),'timing_basis':'whole server equivalent, parallel durations overlap'}
def storage(result):
    return max(sum(v for k,v in step['bytes'].items() if not k.endswith('.py')) for step in result['steps'])
report['benchmark']=dict(wall_seconds=sum(dna['original_seconds'].values()),usd=dna['full_server_equivalent'],
    per_gigabase=dna['usd_per_gb'],max_single_process_kib=max(dna['max_process_kib'],mapping['max_process_kib']),
    assembly_repeat_matches=dna['identical'],measured_retained_intermediates_bytes=max(storage(dna),storage(mapping)),
    input_bytes=dna['input_bytes'],usable_pairs=0,per_pair=None)
arms=[k for k in jobs if k.startswith('power-')]
assert len(arms)==6
report['arms']={k:dict(found=read(base/k/'index.json')['found'],total=80,false=len(read(base/k/'index.json')['false'])) for k in arms}
report['rna']={}
for k in ['blind-old','blind-new','short-one','short-two']:
    r=read(base/k/'index.json')
    report['rna'][k]=dict(rate_pairs_or_reads=r.get('pairs_per_sec',r.get('reads_per_second')),
        max_child_kib=max(item.get('peak_children_kib',item.get('peak_kib')) for item in [r['trim'],r['map']]),
        seconds=jobs[k]['cli_seconds'],equivalent=jobs[k]['equivalent_usd'],disk=jobs[k]['total_bytes_at_exit'])
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
