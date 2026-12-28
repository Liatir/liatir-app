"""Check which control proteins are available. Never rank anything."""
from pathlib import Path
import gzip
import json
import hashlib
import subprocess as sp
from urllib.parse import urljoin

sources=Path('../sources')
ids=['XP_001449211.1','BAI68043.1','BAI68044.1']
def request(group,label):
    root=sources/group
    row=next(r for r in reversed(json.loads((root/'requests.json').read_text())) if r['label']==label and r['status']==200)
    raw=(root/row['file']).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=row['sha256']: raise ValueError(label)
    return row['request']['url'],raw.decode()

def entries(text):
    for record in text.split('>')[1:]:
        desc,*lines=record.splitlines()
        yield desc.split()[0],''.join(lines).strip().upper()

controls=dict(entries(request('mapping','controls')[1]))
assert set(controls)==set(ids)
result={}
for release in ('GCF_000141845.1_ASM14184v1','GCF_000165425.1_ASM16542v1','GCF_000189635.1_JCVI-TTA1-2.2'):
    url,manifest=request('alternatives',release)
    name=release+'_protein.faa.gz'
    md5=next(row.split()[0] for row in manifest.splitlines() if row.split()[-1]=='./'+name)
    url=urljoin(url,name)
    sp.run(['curl','-fsS','--retry','3','--max-time','180',url,'-o',name],check=True)
    raw=Path(name).read_bytes()
    if hashlib.md5(raw).hexdigest()!=md5: raise ValueError('checksum '+name)
    text=gzip.decompress(raw).decode()
    seq=dict(entries(text))
    assert seq and len(seq)==text.count('\n>')+1
    db=Path(release+'.faa')
    db.write_text(text)
    keys=ids[1:] if 'JCVI' in release else ids[:1]
    query=Path(release+'.query')
    query.write_text(''.join('>'+k+'\n'+controls[k]+'\n' for k in keys))
    sp.run(['makeblastdb','-in',str(db),'-out',release,'-dbtype','prot'],check=True)
    columns='qseqid sseqid qlen slen length pident qcovs evalue bitscore'
    matches=sp.check_output(['blastp','-db',release,'-query',str(query),'-num_threads','3','-max_hsps','1',
                   '-evalue','0.00001','-outfmt','6 '+columns],text=True)
    Path(release+'.tsv').write_text(columns.replace(' ','\t')+'\n'+matches)
    row={'url':url,'md5':md5,'sha256':hashlib.sha256(raw).hexdigest(),'size':len(raw),'entries':len(seq),'controls':{}}
    for k in keys:
        hits=[dict(zip(columns.split(),line.split('\t'),strict=True)) for line in matches.splitlines() if line.split()[0]==k]
        row['controls'][k]={'exact':sorted(a for a,s in seq.items() if s==controls[k]),'first':hits[:2],
            'near':[r['sseqid'] for r in hits if float(r['pident'])>=90 and float(r['qcovs'])>=80]}
    result[release]=row
Path('membership.json').write_text(json.dumps(result,indent=2)+'\n')
