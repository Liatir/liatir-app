"""Resume the same three files only. Do not mix markers from interrupted runs."""
from pathlib import Path
import runpy
import json
import concurrent.futures

ranges=runpy.run_path('ranges.py')
transfer=ranges['transfer']
valid=ranges['check_reply']
assert valid(206,'bytes 0-33554431/*',0,33554431,26905274098)
assert valid(206,'bytes 12-55/56',12,55,56)
assert not valid(206,'bytes 11-54/*',12,55,56)
assert not valid(206,'bytes 12-55/57',12,55,56)
assert not valid(200,'bytes 12-55/*',12,55,56)
base=Path('../dna')
jobs=[
 ('SRR356/056/SRR35653256/SRR35653256_subreads.fastq.gz','fa3268d0c5e4f590cef29e68f6bf1c44',26905274098),
 ('SRR133/029/SRR13348929/SRR13348929_1.fastq.gz','3b980323cff24e76ca23e4978a6f34eb',13003698922),
 ('SRR133/029/SRR13348929/SRR13348929_2.fastq.gz','00577944b32ce2e36a7d7c51a0fb92a2',13750675540)]
def get(row):
    rel,md5,size=row
    name=rel.split('/')[-1]
    result=transfer(base/'inputs'/name,'https://ftp.sra.ebi.ac.uk/vol1/fastq/'+rel,md5,size,10 if rel.startswith('SRR356') else 6)
    Path(name+'.json').write_text(json.dumps(result,indent=2)+'\n')
    return name,result
with concurrent.futures.ThreadPoolExecutor(3) as pool:
    results=dict(pool.map(get,jobs))
Path('index.json').write_text(json.dumps(results,indent=2)+'\n')
