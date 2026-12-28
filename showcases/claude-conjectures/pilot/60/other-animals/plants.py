"""Positive and confounded molecules for local controls. No depth or species estimate."""
import random
from pathlib import Path
import json

rng=random.Random(606027)
labels=['intact','inherited','repeated','extra','switch','reach','copied','mixture','cap','gap','shift','duplicate']
def letters(n): return ''.join(rng.choices('ACGT',k=n))
def other(s): return s.translate(str.maketrans('ACGT','CGTA'))
with open('test.fa','w') as fa,open('reads.sam','w') as sam:
    print('@HD\tVN:1.6\tSO:unsorted',file=sam)
    for name in labels: print(f'@SQ\tSN:{name}\tLN:120000',file=sam)
    for name in labels:
        ref=letters(120000)
        p=60000
        segment=letters(169)+other(ref[p-1])
        if name=='shift': segment=segment[:-1]+ref[p-1]
        if name=='repeated': ref=ref[:500]+segment+ref[500+len(segment):]
        print('>'+name,ref,sep='\n',file=fa)
        for copy in range(2):
            for i in range(40):
                holder=not copy and (i<6 or name=='inherited' or (name=='extra' and i<16))
                n=3700+22*(2*i+copy) if not (holder and name=='reach') else 710+22*i
                if holder and name=='duplicate': n=3700
                lo=p-n
                left=list(ref[lo:p])
                right=list(ref[p:p+n])
                for j in range(100,705,100):
                    if copy: left[-j]=other(left[-j])
                    if copy or (holder and name=='switch'): right[j]=other(right[j])
                # A mixture has a linked third genotype in a subset of one copy.
                if holder and name=='mixture':
                    for j in [238,432,536]: left[-j]=other(left[-j])
                left,right=''.join(left),''.join(right)
                middle=segment if holder else ''
                if holder and name=='gap': right=other(right[:1])+right[1:]
                if holder and name=='cap': right='TTAGGC'*7
                def emit(tag,mid):
                    seq=left+mid+right
                    cigar=f'{n}M{len(mid)}I{len(right)}M' if mid else f'{len(seq)}M'
                    print(f'{name}-{copy}-{i}-{tag}',0,name,lo+1,60,cigar,'*',0,0,seq,'*',sep='\t',file=sam)
                emit(0,middle)
                if name=='copied' and holder: emit(1,'')
Path('labels.json').write_text(json.dumps(labels)+'\n')
