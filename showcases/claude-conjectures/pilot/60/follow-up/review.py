"""Read the pinned API Connector responses. No sequence file is opened here."""
from collections import defaultdict, Counter
import csv
import hashlib
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

root = Path('..')
files, errors, ledger = {}, [], []
for path in sorted(root.glob('*/requests.json')):
    if path.parent.name not in {'common','animals','enzymes','rna','prior-details','animals-archive','enzymes-archive','rna-archive','animal-links','rna-links'}:
        continue
    for row in json.loads(path.read_text()):
        key = path.parent.name, row['label']
        f = path.parent / row['file']
        if hashlib.sha256(f.read_bytes()).hexdigest() != row['sha256']:
            raise ValueError(f'Changed response: {f}')
        ledger.append([*key, row['attempt'], row['at'], row['request']['url'], row['status'],
                       row.get('version'), row['size'], row['sha256']])
        if row['status'] == 200 and row['size']:
            files[key] = f
        else:
            errors.append([*key, row['status']])

def table(filename, header, rows):
    with open(filename, 'x', newline='') as f:
        writer = csv.writer(f, delimiter='\t', lineterminator='\n')
        writer.writerow(header.split())
        writer.writerows(rows)

def rows(f, sep='\t'):
    with f.open(newline='') as src:
        for record in csv.DictReader(src, delimiter=sep, quoting=csv.QUOTE_NONE if sep=='\t' else csv.QUOTE_MINIMAL):
            if None in record or None in record.values():
                raise ValueError(f'Bad archive row in {f}')
            yield record

table('requests.tsv', 'group query attempt time url status release bytes sha256', ledger)
info = {'retrievalErrors':errors}
for group in ('animal','rna'):
    links = group+'-links'
    archive = 'animals-archive' if group=='animal' else 'rna-archive'
    ena, ncbi, attrs, xml_members = {}, {}, {}, {}
    flags = defaultdict(set)
    projects = defaultdict(set)
    for (g,key),f in files.items():
        if g == links and key.startswith('xml-'):
            for package in ET.parse(f).iter('EXPERIMENT_PACKAGE'):
                sample = package.find('SAMPLE')
                if sample is None:
                    continue
                meta = {a.findtext('TAG',''):a.findtext('VALUE','') for a in sample.iter('SAMPLE_ATTRIBUTE')}
                meta['sample_alias'] = sample.get('alias','')
                meta['sample_title'] = sample.findtext('TITLE','')
                meta['design'] = package.findtext('EXPERIMENT/DESIGN/DESIGN_DESCRIPTION','')
                for run in package.iter('RUN'):
                    rid = run.attrib['accession']
                    xml_members[rid] = package.find('EXPERIMENT').get('accession')
                    attrs[rid] = meta
        if g == links and key.startswith('runinfo-'):
            for r in rows(f,','):
                rid = r['Run']
                if group=='rna' and not (r['LibrarySource'].upper().startswith('TRANSCRIPTOMIC') or 'RNA' in r['LibraryStrategy'].upper()):
                    continue
                if rid in ncbi and ncbi[rid] != r:
                    flags[rid].add('conflicting NCBI records')
                ncbi[rid] = r
        is_set = g==archive and re.fullmatch(r'(PRJ[EN][AB]|[ES]R[PR])\d+',key)
        if is_set or (g==links and key=='ena-bdelloid'):
            for r in rows(f):
                rid = r['run_accession']
                if group=='rna' and not (r['library_source'].upper().startswith('TRANSCRIPTOMIC') or 'RNA' in r['library_strategy'].upper()):
                    continue
                if rid in ena and ena[rid] != r:
                    flags[rid].add('conflicting ENA records')
                ena[rid] = r
                projects[key].add(rid)
    def value(rid, a, b):
        return ena.get(rid,{}).get(a) or ncbi.get(rid,{}).get(b,'')
    all_ids = sorted(ena.keys() | ncbi.keys())
    labels = defaultdict(set)
    members = defaultdict(list)
    for rid in all_ids:
        e, n = ena.get(rid,{}), ncbi.get(rid,{})
        if rid not in ena or rid not in ncbi:
            flags[rid].add('one archive')
        if n and xml_members.get(rid)!=n['Experiment']:
            flags[rid].add('XML linkage')
        for a,b in [('experiment_accession','Experiment'),('study_accession','BioProject'),('tax_id','TaxID'),
                    ('sample_accession','BioSample'),('secondary_sample_accession','Sample'),('base_count','bases')]:
            if e.get(a) and n.get(b) and e[a]!=n[b]:
                flags[rid].add(a+' conflict')
        for field,key in [('experiment',value(rid,'experiment_accession','Experiment')),
                          ('sample',value(rid,'sample_accession','BioSample')),
                          ('submitted ID',value(rid,'sample_alias','SampleName')),
                          ('runhash',n.get('RunHash')),('readhash',n.get('ReadHash'))]:
            if key and key.lower() not in ('missing','not applicable','not provided','unknown','na'):
                labels[field,key].add(rid)
        for md5 in e.get('fastq_md5','').split(';'):
            if md5:
                labels['file',md5].add(rid)
        project=value(rid,'study_accession','BioProject')
        members[project].append(rid)
        if group=='rna':
            if rid in {'SRR7962068','SRR27129953'}: flags[rid].add('trial')
            if rid in {'SRR3185495','SRR3187155'}: flags[rid].add('reserved')
            if (value(rid,'secondary_study_accession','SRAStudy') in ('ERP123501','SRP228822') or
                project in ('PRJEB39927','PRJNA588092') or
                rid in {'SRR7962068','SRR2429147','SRR2430028','SRR2430030','SRR2430032'}):
                flags[rid].add('replay')
    duplicates = []
    for (field,key),runs in sorted(labels.items()):
        if len(runs)<2:
            continue
        duplicates.append([field,key,','.join(sorted(runs))])
        for rid in runs:
            flags[rid].add('shared '+field)
    # Quarantine the complete component connected to a trial or prior release.
    excluded = {r for r in all_ids if flags[r] & {'trial','replay','reserved'}}
    while True:
        before=len(excluded)
        for runs in labels.values():
            if excluded & runs:
                excluded.update(runs)
        if len(excluded)==before: break
    for rid in excluded:
        if not flags[rid] & {'trial','replay','reserved'}:
            flags[rid].add('linked exclusion')
    detail=[]
    for rid in all_ids:
        e,n = ena.get(rid,{}), ncbi.get(rid,{})
        v = lambda a,b: value(rid,a,b)
        detail.append([rid,v('study_accession','BioProject'),v('secondary_study_accession','SRAStudy'),
                       v('experiment_accession','Experiment'),v('sample_accession','BioSample'),
                       v('secondary_sample_accession','Sample'),v('sample_alias','SampleName'),
                       v('library_name','LibraryName'),v('scientific_name','ScientificName'),
                       v('base_count','bases'),e.get('fastq_md5',''),n.get('ReadHash',''),e.get('sample_title',''),
                       e.get('experiment_title',''),'; '.join(sorted(flags[rid])) or 'verify specimen and strain',
                       json.dumps(attrs.get(rid,{}),sort_keys=True)])
    header='run project study experiment biosample sample alias library name bases md5 readHash sampleTitle experimentTitle flags attributes'
    table(group+'.tsv',header,detail)
    table(group+'-shared.tsv','field identity runs',duplicates)
    info[group] = dict(ena=len(ena),ncbi=len(ncbi),union=len(all_ids),ncbiOnly=sorted(ncbi.keys()-ena.keys()),
                       enaOnly=sorted(ena.keys()-ncbi.keys()),projects={p:len(rr) for p,rr in members.items()},
                       lists={p:len(rr) for p,rr in projects.items()},warnings=Counter(k for s in flags.values() for k in s))
    if group=='rna':
        rob=[r for r in detail if r[1]=='PRJNA1142504']
        table('rob1.tsv',header,rob)
        info['rob1']=[[r[0],r[4],r[6],r[7],r[14]] for r in rob]
        if len(rob)!=16: info['retrievalErrors'].append(['Rob1','expected 16',len(rob)])
Path('inventory.json').write_text(json.dumps(info,indent=2)+'\n')
