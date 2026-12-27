"""Reconstruct the previous detector's eligible set separately, including missed places."""
from pathlib import Path
import csv
import gzip
import json
import sys
import re

base,work=map(Path,sys.argv[1:3])
old={}
for test in ('two-forms','other-lines','one-copy'):
    src=base/test/'results'
    with gzip.open(src/'sites.json.gz') as f: data=json.load(f)
    if test=='two-forms':
        with open(src/'count-ancestor.tsv') as f: counts=list(csv.DictReader(f,delimiter='\t'))
    else:
        with gzip.open(src/'count-ancestor.json.gz') as f: counts=json.load(f)['counts']
    keep=set()
    for c in counts:
        if c['kind']!='candidate': continue
        j,r,left,right=(int(c[k]) for k in ['joined','retained','left','right'])
        if min(j,r)>=3 and min(left,right)>=2 and 50*min(2*j,left+right)>=2*j+left+right:
            keep.add(int(c['start'] if test=='two-forms' else c['pos']))
    for s in data.get('loci',data.get('qualified')):
        if s['kind']=='candidate' and s['pos'] in keep and s['pos']!=13321529 and (test=='two-forms' or s['represents']):
            old[(s.get('contig','CP075497.1'),s['pos'])]=s

def words(seq):
    rc=seq.translate(str.maketrans('ACGT','TGCA'))[::-1]
    # The legacy match uses 12-mers. Its genome uniqueness filter uses 25-mers.
    return {min(seq[i:i+12],rc[len(seq)-12-i:len(seq)-i]) for i in range(len(seq)-11) if re.fullmatch('[ACGT]+',seq[i:i+12])}

refs={str(c)+':'+str(p):(s['len'],words(s['segment'])) for (c,p),s in old.items()
      if all(4*s[a]['with']<=s[a]['n'] for a in ('L','R'))}
matches={k:[] for k in refs}
for i in range(1,int(sys.argv[3])+1):
    for s in json.loads((work/f'sites-VAGA-a-{i}.json').read_text())['sites']:
        if s['kind']!='candidate' or s['reasons']: continue
        seq=words(s['segment'])
        for key,(length,expected) in refs.items():
            if abs(length-s['len'])*5<=length and 2*len(expected & seq)>=len(expected):
                matches[key].append([s['contig'],s['pos'],s['end']])
print(json.dumps(matches))
