"""Recheck the proposed aliases without the original alignment program."""
from pathlib import Path
from Bio import SeqIO
from Bio.Seq import Seq
from Bio.Align import PairwiseAligner
from zipfile import ZipFile
from xml.dom import minidom
import csv
import gzip
import json
import hashlib

prior=json.loads(Path('../locus/index.json').read_text())
controls={}
for run,protein,expected in [('AB544065','XP_012654321.1','BAI68043.1'),('AB544066','XP_001030237.2','BAI68044.1')]:
    transcript=SeqIO.read('../sources/identities/'+run+'-1.txt','embl')
    original=SeqIO.to_dict(SeqIO.parse('../sources/mapping/controls-1.txt','fasta'))[expected]
    with gzip.open('../locus/cds_from_genomic.fna.gz','rt') as f:
        ids=[record for record in SeqIO.parse(f,'fasta') if str(record.seq) in transcript.seq and len(record.seq)>3000]
    [hit]=ids
    if protein not in hit.id or protein not in prior['transcripts'][run][0]['sseqid']: raise ValueError('Different gene')
    translated=hit.seq.translate(table=6,cds=True)
    pos=original.seq.find(translated)
    if pos<0 or original.seq.count(translated)!=1: raise ValueError('ambiguous protein')
    locus={s.split('locus_tag=')[1].split(';')[0] for s in [a[-1] for a in prior['loci']] if protein in s and 'locus_tag=' in s}
    controls[run]=dict(accession=protein,source=expected,cds=len(hit.seq),aa=len(translated),omitted_start=pos,
                       omitted_end=len(original.seq)-pos-len(translated),locus=sorted(locus))

# Read the labelled supplementary sequences separately. Test only annotated Ku alternatives.
with ZipFile('../locus/S1.docx') as fh:
    doc=minidom.parseString(fh.read('word/document.xml'))
rows=[''.join(t.firstChild.data for t in p.getElementsByTagName('w:t') if t.firstChild)
      for p in doc.getElementsByTagName('w:p')]
ref={}
with open('../sources/references/ku80-map-1.txt') as table:
    for r in csv.DictReader(table,delimiter='\t'):
        for acc in r['RefSeq'].strip('; ').split('; '):
            if acc: ref[acc]=[r['Entry'],r['Entry version'],r['Sequence version']]
with gzip.open('../refseq/GCF_000165425.1_ASM16542v1_protein.faa.gz','rt') as f:
    proteins={r.id:str(r.seq) for r in SeqIO.parse(f,'fasta') if r.id in ref}
align=PairwiseAligner(mode='local',match_score=2,mismatch_score=-1,open_gap_score=-8,extend_gap_score=-1)
for index,tag in [(0,'Ku80c'),(1,'Ku80a')]:
    start=next(i for i,s in enumerate(rows) if s.strip().startswith('>') and ('FLAG-'+tag).lower() in s.lower() and
               ('FLAG-'+tag+'a').lower() not in s.lower() and ('FLAG-'+tag+'c').lower() not in s.lower())
    seq=''
    for p in rows[start+1:]:
        if p.strip().startswith('>'): break
        seq+=''.join(c for c in p.upper() if c in 'ACGT')
    if len(seq)!=prior['lengths'][index]: raise ValueError('different document sequence')
    frames=[str(s[i:i+((len(s)-i)//3)*3].translate(6)) for s in [Seq(seq),Seq(seq).reverse_complement()] for i in range(3)]
    scores=sorted([(max(align.score(frame,s) for frame in frames),k) for k,s in proteins.items()],reverse=True)
    best=scores[0][1]
    if best!=prior['ku']['row'+str(index)][0]['sseqid'] or scores[0][0]==scores[1][0]: raise ValueError('Ku mismatch')
    controls[tag]=dict(accession=best,uniprot=ref[best],local_scores=scores)
Path('index.json').write_text(json.dumps({'agreed':True,'controls':controls},indent=2)+'\n')
