"""Re-read raw SAM columns. Check supported classes, unique end votes and control specificity."""
from collections import defaultdict, Counter
import json
import re
from pathlib import Path

design=json.loads(Path('design.json').read_text())
report=json.loads(Path('index.json').read_text())
def rows(path):
    with open(path) as f:
        for line in f:
            if line.startswith('@'):continue
            a=line.rstrip().split('\t')
            yield a[0],int(a[1]),a[2],int(a[3])-1,a[5],a[11:]

def records(file):
    groups=defaultdict(list)
    for k,flag,c,x,ops,fields in rows(file):
        if not flag&4:
            assert re.fullmatch(r'\d+M',ops)
            groups[k].append((c,x,x+int(ops[:-1]),bool(flag&16)))
    return groups
observed=records('short.sam')
family=records('family.sam')
ends=defaultdict(Counter)
for label in design['short']:
    for i in range(128):
        token=f'{label}|{i}'
        hits=observed[token]
        called='absent' if not hits else 'multiple' if len(hits)>1 else 'elsewhere'
        if len(hits)==1:
            ref,start,end,reverse=hits[0]
            if ref=='end':
                if start<2300<end:called='left'
                if start<3700<end:called='right'
        if called not in ('left','right') and len(family[token])==1 and family[token][0][-1]:
            called=family[token][0][0]
        ends[label][called]+=1
assert ends==report['short']
placements=json.loads(Path('../prepare/index.json').read_text())['placements']
table=defaultdict(Counter)
for k,flag,c,x,cigar,fields in rows('messages.Aligned.out.sam'):
    if flag&2304:continue
    y=x+sum(int(n) for n in re.findall(r'(\d+)[MDN=X]',cigar))
    tag=k.partition('|')[0]
    name='unspliced'
    if flag&4:name='absent'
    elif 'NH:i:1' not in fields:name='multiple'
    elif c.startswith('CP'):
        name='native'
        if tag in placements:
            m=placements[tag]
            if c==m['contig'] and m['start']<=x<y<=m['end']:name='known'
    elif 'N' in cigar:
        if cigar.count('N')>1:name='other'
        elif x>=2300 and y<=3700:name='core'
        elif x<2300 and y>3700:name='around'
        else:name='edge'
    elif x<2300<y:name='readthrough'
    table[tag][name]+=1
assert table==report['ordinary']
if set(table)!=set(design['ordinary']) or any(sum(r.values())!=128 for r in table.values()):
    raise ValueError('incomplete controls')
report['independent']=True
Path('index.json').write_text(json.dumps(report,indent=2)+'\n')
