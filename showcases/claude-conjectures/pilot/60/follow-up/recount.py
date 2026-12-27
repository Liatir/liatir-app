"""Compare the run sets to separate parses of ENA and NCBI XML."""
import json
from pathlib import Path
import xml.dom.minidom as dom
import csv
from hashlib import file_digest

out = json.loads(Path('inventory.json').read_text())
def text(element, tag):
    matches = element.getElementsByTagName(tag)
    return ''.join(t.data for t in matches[0].childNodes if t.nodeType==t.TEXT_NODE) if matches else ''

for kind, group in [('rna','rna-archive'),('animal','animals-archive')]:
    links = Path('../'+kind+'-links')
    usa, europe = set(),set()
    for f in links.glob('xml-*-*.txt'):
        if not f.read_bytes().strip().startswith(b'<'): continue
        doc = dom.parse(str(f))
        for p in doc.getElementsByTagName('EXPERIMENT_PACKAGE'):
            if kind=='rna' and 'TRANSCRIPTOMIC' not in text(p,'LIBRARY_SOURCE') and 'RNA' not in text(p,'LIBRARY_STRATEGY').upper():
                continue
            usa.update(x.getAttribute('accession') for x in p.getElementsByTagName('RUN'))
        doc.unlink()
    for f in [*Path('../'+group).glob('*.txt'), *links.glob('ena-bdelloid-*.txt')]:
        lines = f.read_text().splitlines()
        if not lines or 'run_accession' not in lines[0].split('\t'): continue
        keys = lines[0].split('\t')
        for line in lines[1:]:
            r = dict(zip(keys,line.split('\t'),strict=True))
            if kind!='rna' or 'TRANSCRIPTOMIC' in r['library_source'] or 'RNA' in r['library_strategy'].upper():
                europe.add(r['run_accession'])
    with open(kind+'.tsv') as f:
        saved = list(csv.DictReader(f,delimiter='\t'))
    listed = set(r['run'] for r in saved)
    ref = out[kind]
    match = (len(usa)==ref['ncbi'] and len(europe)==ref['ena'] and sorted(usa-europe)==ref['ncbiOnly']
             and sorted(europe-usa)==ref['enaOnly'] and listed==usa|europe and len(listed)==len(saved))
    out[kind]['independent'] = dict(agree=match,xml=len(usa),ena=len(europe),difference=sorted(listed^(usa|europe)))
    if not match: out['retrievalErrors'].append([kind,'independent recount disagreement'])
out['tables'] = {}
for path in sorted(Path('.').glob('*.tsv')):
    with path.open('rb') as f:
        out['tables'][path.name] = file_digest(f,'sha256').hexdigest()
Path('index.json').write_text(json.dumps(out,indent=2)+'\n')
