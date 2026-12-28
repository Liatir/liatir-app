import { url } from './request.js';

const project = ['PRJNA962496','PRJNA680543','PRJNA494578','PRJNA588092','PRJEB39927','PRJNA1025930','PRJNA313073','PRJNA1142504'];
const old = ['ERP123501','SRP228822','SRR7962068','SRR2429147','SRR2430028','SRR2430030','SRR2430032'];
const accessions = ['PRJEB40642','PRJEB36817','PRJEB77269','PRJEB73705','PRJEB41162','ERR6548140','SRR15687574','ERR15934781','SRR27483171','ERR15551148','ERR15611237','ERR12033965','SRR32862142','SRR31644288','SRR30785884','SRR30172105','SRR27957044','SRR35653256'];
const ena = 'https://www.ebi.ac.uk/ena/portal/api/';
const eutils = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
const reads = { result: 'read_run',format:'tsv',fields:'study_accession,secondary_study_accession,experiment_accession,run_accession,sample_accession,secondary_sample_accession,sample_alias,experiment_alias,library_name,scientific_name,tax_id,sample_title,experiment_title,library_source,library_strategy,library_selection,library_layout,instrument_model,base_count,read_count,fastq_ftp,fastq_md5,fastq_bytes,first_public,last_updated' };
const report = accession => [accession, url(ena+'filereport',{...reads,accession})];
const search = (label,term) => [label,url(eutils+'esearch.fcgi',{db:'sra',term,retmode:'json',retmax:10000})];
const assembly = id => [id, 'https://api.ncbi.nlm.nih.gov/datasets/v2/genome/accession/'+id+'/dataset_report'];

export const batches = {
  'animals-archive': [
    ...accessions.map(report),
    ...['GCA_914767885','GCA_965603825'].map(assembly),
    ...accessions.filter(x=>!x.startsWith('PRJ')).map(id=>search('ncbi-'+id,id+'[ACCN]')),
    ['au-animal','https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13896753/fullTextXML']
  ],
  'rna-archive': [
    ...[...project,...old].map(report),
    ['taxon','https://www.ebi.ac.uk/ena/taxonomy/rest/scientific-name/Bdelloidea'],
    search('ncbi-bdelloid','Bdelloidea[Organism] AND (transcriptomic[Source] OR "RNA-Seq"[Strategy] OR "miRNA-Seq"[Strategy] OR "ncRNA-Seq"[Strategy] OR "small RNA"[All Fields])'),
    ...project.map(id=>search('ncbi-'+id,id+'[BioProject]')),
    ['geo-rob1',url(eutils+'esearch.fcgi',{db:'gds',term:'PRJNA1142504',retmode:'json'})],
    assembly('GCA_021613535.1')
  ],
  'enzymes-archive': [
    ...['GCA_025491095.1','GCA_019059635.1','GCA_021613535.1','GCA_000513175.1'].map(assembly),
    ...['PiggyMac','Tpb1','Tpb2','Ku80c'].map(name=>[name,url('https://rest.uniprot.org/uniprotkb/search',{
      query:'(organism_name:"'+(name.startsWith('Tpb')?'Tetrahymena thermophila':'Paramecium tetraurelia')+'") AND ('+name+')',
      format:'tsv',fields:'accession,id,gene_names,protein_name,organism_name,length,version,sequence_version,xref_refseq,xref_embl',size:100})]),
    ...['Paramecium tetraurelia','Tetrahymena thermophila'].map((name,i)=>['proteome-'+i,url('https://rest.uniprot.org/proteomes/search',{query:'organism_name:"'+name+'"',format:'json',size:25})]),
    ['dfam','https://www.dfam.org/api/families/DF003575703'],
    ['foldseek-catalogue','https://search.foldseek.com/api/databases']
  ]
};

const auditBase = 'https://raw.githubusercontent.com/rpinho/claude-conjectures/905c061a6f5234bacbef154f7b57024ae833e6a9/';
batches['prior-details'] = [
  ...['README.md','docs/data.json','leaderboard_100.json','COMMUNITY_PRIOR_ART.md','specialist_audit/INDEPENDENT_EXTENSIONS.md'].map((path,i)=>['audit-'+i,auditBase+path]),
  ...['PMC7161955','PMC5238731','PMC3861120'].map(id=>[id,'https://www.ebi.ac.uk/europepmc/webservices/rest/'+id+'/fullTextXML']),
  ['papers',url('https://www.ebi.ac.uk/europepmc/webservices/rest/search',{
    query:['10.1101/gad.547309','10.1091/mbc.e09-12-1079','10.1186/s12915-025-02272-1','10.64898/2026.12.16.774489','10.1101/2025.10.23.681605','10.1016/j.cub.2022.10.043','10.1073/pnas.2421883122','10.1101/2025.07.16.664580'].map(x=>'DOI:"'+x+'"').join(' OR '),format:'json',resultType:'core'})],
  ['worm-control','https://api.crossref.org/works/10.21105/joss.07385'],
  ['water-flea',url('https://api.openalex.org/works',{search:'"Daphnia" AND "water flea" AND "AD008"','per-page':25})]
];

export async function expand(point, read) {
  const batch = [];
  if (point==='transcripts') {
    const ids=JSON.parse(await read('expressed','messages-1.txt')).esearchresult.idlist;
    if (!ids.length || ids.length>100) throw Error('missing messenger controls');
    batch.push(['messages',url(eutils+'efetch.fcgi',{db:'nuccore',id:ids.join(','),rettype:'gb',retmode:'text'})]);
  }
  if (point==='panel-restore') {
    const ledger=JSON.parse(await read('frozen/panel-links','requests.json'));
    for (const label of ['UP000000600','UP000009168']) {
      const row=ledger.findLast(r=>r.label===label&&r.status===200);
      batch.push([label,row.request.url]);
    }
    const root='https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/147/415/';
    batch.push(['algae',root],['algae-md5',root+'GCF_000147415.1_v_1.0/md5checksums.txt']);
  }
  if (point==='retrieval') {
    // Restore only the lost controls by exact URL from their previous receipts.
    for (const [group,labels] of [
      ['replication',['elements']],['panel-links',['mobile']],
      ['rna-controls',['food','algal','growth']],['model-links',['af-archive','af-list']]
    ]) {
      const ledger=JSON.parse(await read('frozen/'+group,'requests.json'));
      for (const label of labels) {
        const old=ledger.findLast(r=>r.label===label&&r.status===200);
        if (old) batch.push([label,old.request.url]);
      }
    }
    batch.push(['af-help','https://alphafold.ebi.ac.uk/faq'],
      ['af-cloud','https://raw.githubusercontent.com/google-deepmind/alphafold/main/afdb/README.md'],
      ['af-access','https://alphafold.ebi.ac.uk/api/openapi.json'],
      ['af-ftp','https://ftp.ebi.ac.uk/pub/databases/alphafold/latest/README.txt'],
      ['algal-check','https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/147/415/GCF_000147415.1_v1.0/md5checksums.txt'],
      ['food-check','https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/005/845/GCF_000005845.2_ASM584v2/md5checksums.txt']);
  }
  if (point==='replication') {
    const ids=JSON.parse(await read('rna-controls','control-elements-1.txt')).esearchresult.idlist;
    batch.push(['elements',url(eutils+'efetch.fcgi',{db:'nuccore',id:ids.join(','),rettype:'gb',retmode:'text'})]);
  }
  if (point==='panel-links') {
    const ids=JSON.parse(await read('reference-pairs','athena-1.txt')).esearchresult.idlist;
    batch.push(['elements',url(eutils+'esummary.fcgi',{db:'nuccore',id:ids.join(','),retmode:'json'})]);
    batch.push(['mobile',url(eutils+'efetch.fcgi',{db:'nuccore',id:ids.join(','),rettype:'fasta',retmode:'text'})]);
  }
  if (point === 'prior-details') {
    for (const group of ['animals','enzymes','rna']) {
      const { index, rows } = JSON.parse(await read(group, 'index.json'));
      for (const [label,info] of Object.entries(index)) {
        if (!info.more) continue;
        const row = rows.findLast(r=>r.label===label);
        const page = new URL(row.request.url);
        if (label.startsWith('oa-')) {
          for (let i=2;i<=Math.ceil(info.total/50);i++) {
            page.searchParams.set('page',i);
            batch.push([group+'-'+label+'-'+i,page.href]);
          }
        } else {
          const cursor = JSON.parse(await read(group,row.file)).nextCursorMark;
          if (!cursor || info.total>100) throw Error('Review pagination');
          page.searchParams.set('cursorMark',cursor);
          batch.push([group+'-'+label+'-2',page.href]);
        }
      }
    }
  }
  if (point === 'rna-links' || point === 'animal-links') {
    const isRNA=point==='rna-links';
    const group=isRNA?'rna-archive':'animals-archive';
    const ledger=JSON.parse(await read(group,'requests.json'));
    const ids=new Set();
    for (const row of ledger.filter(r=>r.label.startsWith('ncbi-') && r.status===200)) {
      const hit=JSON.parse(await read(group,row.file)).esearchresult;
      if (!hit || hit.idlist.length!==Number(hit.count)) throw Error('Incomplete SRA query');
      for (const id of hit.idlist) ids.add(id);
    }
    const list=[...ids];
    for (let i=0;i<list.length;i+=40) {
      for (const format of ['runinfo','xml']) {
        batch.push([format+'-'+i,url(eutils+'efetch.fcgi',{db:'sra',id:list.slice(i,i+40).join(','),rettype:format,retmode:format==='xml'?'xml':'text'})]);
      }
    }
    if (isRNA) {
      const taxa=JSON.parse(await read(group,'taxon-1.txt'));
      const id=taxa.find(x=>x.scientificName==='Bdelloidea')?.taxId;
      if (!id || !/^\d+$/.test(id)) throw Error('Bdelloidea identity');
      batch.push(['ena-bdelloid',url(ena+'search',{...reads,limit:0,query:'tax_tree('+id+') AND (library_source="TRANSCRIPTOMIC" OR library_strategy="RNA-Seq" OR library_strategy="miRNA-Seq" OR library_strategy="ncRNA-Seq")'})]);
    }
  }
  if (point === 'gaps') {
    const ids=JSON.parse(await read('references','proteomes-ncbi-1.txt')).esearchresult.idlist;
    batch.push(['assemblies',url(eutils+'esummary.fcgi',{db:'assembly',id:ids.join(','),retmode:'json'})]);
  }
  if (point === 'versions') {
    for (const key of ['para','tet']) {
      const result = JSON.parse(await read('identities',key+'-1.txt')).esearchresult;
      if (result.idlist.length!==Number(result.count)) throw Error('Missing protein accession');
      batch.push([key+'-proteins',url(eutils+'esummary.fcgi',{db:'protein',id:result.idlist.join(','),retmode:'json'})]);
    }
    const {rob1} = JSON.parse(await read('review','index.json'));
    batch.push(['sample-ids',url(eutils+'esearch.fcgi',{db:'biosample',retmode:'json',term:rob1.map(r=>r[1]+'[Accession]').join(' OR ')})]);
  }
  if (point==='sizes') {
    const ids = new Set();
    for (const model of [0,1,2,3]) {
      const data = (await read('specimens','tissue-'+model+'-1.txt')).trimEnd().split('\n');
      const header = data.shift().trim().split('\t');
      if (!header.includes('tax_id')) throw Error('Screen fields');
      for (const line of data) {
        const r = Object.fromEntries(line.split('\t').map((v,i)=>[header[i],v]));
        if (isWhole(r) && /^[0-9]+$/.test(r.tax_id)) ids.add(r.tax_id);
      }
    }
    const sorted = [...ids].sort();
    for (let i=0;i<sorted.length;i+=75) batch.push(['goat-'+i,goat(sorted.slice(i,i+75))]);
    const search=JSON.parse(await read('versions','sample-ids-1.txt')).esearchresult;
    if (Number(search.count)===16) batch.push(['biosamples',url(eutils+'efetch.fcgi',{db:'biosample',id:search.idlist.join(','),retmode:'xml'})]);
  }
  return [...(batches[point]||[]), ...batch];
}

const uniprot = query => url('https://rest.uniprot.org/uniprotkb/search',{
  query,format:'tsv',fields:'accession,id,gene_names,protein_name,organism_name,length,version,sequence_version,xref_refseq,xref_embl,xref_proteomes',size:500
});
const enaGenome = {
  ...reads, fields:'run_accession,study_accession,sample_accession,secondary_sample_accession,sample_alias,scientific_name,tax_id,sample_title,experiment_title,library_name,instrument_model,base_count,read_count,library_selection,fastq_md5'
};
const models = ['Sequel II','Sequel IIe','Revio','Vega'];
const queryTaxon = 'tax_tree(33208) AND library_source="GENOMIC" AND library_strategy="WGS" AND ';
const europe = 'https://www.ebi.ac.uk/europepmc/webservices/rest/';
batches['identities'] = [
  ['pgm',uniprot('taxonomy_id:5888 AND (gene:PGM OR gene:PIGGYMAC OR protein_name:piggybac OR gene:PTETG*140146 OR P1140146)')],
  ['ku',uniprot('taxonomy_id:5888 AND (gene:KU80* OR protein_name:ku80 OR protein_name:"DNA end binding" OR PTET.51.1.P1140146)')],
  ['tpb',uniprot('proteome:UP000009168 AND (gene:TPB* OR protein_name:piggybac OR xref:embl-AB544065 OR xref:embl-AB544066)')],
  ...['D2Z1K5','D2Z1K6'].map(id=>[id,'https://rest.uniprot.org/uniprotkb/'+id+'.json']),
  ...['PMC2779751','PMC12220480'].map(id=>[id,europe+id+'/fullTextXML']),
  ...['AB544065','AB544066'].map(id=>[id,'https://www.ebi.ac.uk/ena/browser/api/embl/'+id]),
  ['tet',url(eutils+'esearch.fcgi',{db:'protein',term:'"Tetrahymena thermophila"[Organism] AND (TPB1 OR TPB2 OR piggybac)',retmode:'json'})],
  ['para',url(eutils+'esearch.fcgi',{db:'protein',term:'"Paramecium tetraurelia"[Organism] AND (piggyMac OR PGM OR Ku80c OR P1140146)',retmode:'json'})],
  ['rob1',url(eutils+'esearch.fcgi',{db:'biosample',term:'PRJNA1142504[BioProject]',retmode:'json',retmax:100})],
  ['goat',url('https://goat.genomehubs.org/api/v2/search',{query:'tax_name(Eurytemora carolleeae)',result:'taxon',fields:'genome_size,ploidy,assembly_span',taxonomy:'ncbi',includeEstimates:true})],
  ['assembly',assembly('GCA_964057225.1')[1]],
  ...['SAMN45124344','SAMN47579241','SAMN43906909','SAMN43079796','SAMN39911976','SAMEA110398459','SAMN39335572'].map(id=>[id,'https://www.ebi.ac.uk/biosamples/samples/'+id]),
  ...['Blepharisma stoltei IES','Pilatobius PRJEB63369','PRJEB41162 genomics','Eurytemora carolleeae genome','Daphnia longicephala PT-GA-1','Perdita meconis genome','SRR15687574','ERR15934781'].map((q,i)=>['article-'+i,url(europe+'search',{query:q,format:'json',pageSize:15,resultType:'core'})])
];
batches['screen'] = [
  ['fields',ena+'returnFields?result=read_run'],
  ...models.map((model,i)=>['pacbio-'+i,url(ena+'search',{...enaGenome,query:queryTaxon+'instrument_model="'+model+'"',limit:0})])
];

function goat(ids) {
  return url('https://goat.genomehubs.org/api/v2/search',{query:'tax_eq('+ids.join(',')+')',result:'taxon',
    fields:'genome_size,ploidy,assembly_span',taxonomy:'ncbi',includeEstimates:true,size:100}).replaceAll('+','%20');
}
function isWhole(r) {
  return /\bwhole\b|\bentire\b/i.test([r.tissue_type,r.tissue_lib,r.sample_title,r.sample_alias].join(' ').replaceAll('_',' '));
}
batches.specimens = models.map((model,i)=>['tissue-'+i,url(ena+'search',{
  fields:'run_accession,sample_accession,scientific_name,tax_id,sample_alias,sample_title,tissue_type,tissue_lib,sex,dev_stage,specimen_voucher,isolate,base_count',
  result:'read_run',format:'tsv',query:queryTaxon+'instrument_model="'+model+'"',limit:0})]);
batches.versions = [
  ['goat',goat([1294199,473160,85468,3020902])],
  ['pgm-pmc','https://pmc.ncbi.nlm.nih.gov/articles/PMC2779751/'],
  ['pgm-crossref','https://api.crossref.org/works/10.1101/gad.547309'],
  ['ku-names',uniprot('proteome:UP000000600 AND (xref:pfam-PF02735 OR xref:pfam-PF03730 OR protein_name:Ku)')],
  ['pgm-names',uniprot('proteome:UP000000600 AND (xref:pfam-PF13843 OR protein_name:transposase)')],
  ...['UP000000600','UP000009168'].map(p=>[p,url('https://rest.uniprot.org/uniprotkb/stream',{
    query:'proteome:'+p,format:'tsv',fields:'accession,gene_names,length,version,sequence_version,xref_refseq,xref_embl,fragment'})]),
  ...['SAMN45124344','SAMN47579241','SAMN43906909','SAMN43079796','SAMN39911976','SAMEA110398459','SAMN39335572'].map(id=>[id,'https://www.ebi.ac.uk/ena/browser/api/xml/'+id]),
  ['ble',url(europe+'search',{query:'"Blepharisma" AND "internal eliminated sequences"',format:'json',resultType:'core'})],
  ['cap',url(europe+'search',{query:'"Oscheius tipulae" AND "telomere" AND "elimination"',format:'json',resultType:'core'})]
];

batches.mapping = [
  ['piggy',uniprot('GSPATT00016627001 OR GSPATG00016627001 OR XP_001449211.1')],
  ['ku80',uniprot('P1140146 OR PTET.51.1.P1140146 OR PTET.51.1.G1140146 OR gene:KU80c')],
  ['tpbrefs',uniprot('AB544065 OR AB544066 OR BAI68043.1 OR BAI68044.1')],
  ['controls',url(eutils+'efetch.fcgi',{db:'protein',id:'XP_001449211.1,BAI68043.1,BAI68044.1',rettype:'fasta',retmode:'text'})],
  ...['UP000000600','UP000009168'].map(p=>[p,url('https://rest.uniprot.org/uniprotkb/stream',{query:'proteome:'+p,format:'fasta'})]),
  ['PMC9942856',europe+'PMC9942856/fullTextXML'],
  ['worm',url(europe+'search',{query:'DOI:"10.1016/j.cub.2022.10.043"',format:'json',resultType:'core'})],
  ['proteins',url(eutils+'efetch.fcgi',{db:'protein',id:'XP_001449211.1,BAI68043.1,BAI68044.1',rettype:'gp',retmode:'text'})],
  ['ref', 'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/021/613/535/GCA_021613535.1_ASM2161353v1/md5checksums.txt'],
  ['oldref', 'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/000/513/175/GCA_000513175.1_ASM51317v1/md5checksums.txt'],
  ['related',url(europe+'search',{query:'"Paramecium" AND "PTET.51.1.P1140146"',format:'json',resultType:'core'})]
];

batches.references = [
  ['oldref','https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/000/513/175/GCA_000513175.1_AMS_PRJEB1171_v1/md5checksums.txt'],
  ['edmond',url('https://edmond.mpg.de/api/datasets/:persistentId/',{persistentId:'doi:10.17617/3.83'})],
  ['worm',europe+'PMC9729473/fullTextXML'],
  ['mic','https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/914/767/885/GCA_914767885.1_Bstoltei_ATCC30299_MIC_1.0/md5checksums.txt'],
  ['mac','https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/965/603/825/GCA_965603825.1_Bstoltei_ATCC30299_MAC_1.00/md5checksums.txt'],
  ['ku80-study',url(europe+'search',{query:'"Ku80c" AND "Pgm" AND "Paramecium"',format:'json',resultType:'core',pageSize:20})],
  ['ku80-map',uniprot('taxonomy_id:5888 AND (xref:pfam-PF02735 OR xref:interpro-IPR014893)')],
  ['proteomes-ncbi',url(eutils+'esearch.fcgi',{db:'assembly',term:'(Paramecium tetraurelia[Organism] OR Tetrahymena thermophila[Organism]) AND latest[filter]',retmode:'json',retmax:100})],
  ['animals-article',url(europe+'search',{query:'"programmed DNA elimination" AND ("lamprey" OR "birds" OR "copepods" OR "Caenorhabditis")',format:'json',pageSize:90,resultType:'core'})],
  ['short-rna-article',url(europe+'search',{query:'TITLE:"Multitasking of the piRNA Silencing Machinery"',format:'json',resultType:'core'})],
  ...['UP000663828','UP000663832','UP000663829','UP000663866','UP000663870','UP000663873'].map(p=>[p,url('https://rest.uniprot.org/uniprotkb/stream',{query:'proteome:'+p,format:'tsv',fields:'accession,gene_names,xref_alphafolddb'})])
];

batches.gaps = [
  ['worm','https://pmc.ncbi.nlm.nih.gov/articles/PMC9729473/'],
  ['edmond-doi','https://api.datacite.org/dois/10.17617/3.83'],
  ['edmond-files',url('https://edmond.mpg.de/api/datasets/:persistentId/versions/:latest/files',{persistentId:'doi:10.17617/3.83'})],
  ['short-rna',europe+'PMC4858778/fullTextXML'],
  ['para-ncbi','https://api.ncbi.nlm.nih.gov/datasets/v2/genome/taxon/5888/dataset_report'],
  ['tet-ncbi','https://api.ncbi.nlm.nih.gov/datasets/v2/genome/taxon/5911/dataset_report'],
  ['protein-record',url(eutils+'esummary.fcgi',{db:'protein',id:'XP_001449211.1',retmode:'json'})],
  ['old-paramecium','https://ftp.ncbi.nlm.nih.gov/genomes/all/annotation_releases/5888/'],
  ['rotifer-lengths',url(ena+'filereport',{...reads,accession:'PRJNA313073',fields:'run_accession,read_count,base_count,library_layout,library_selection,library_strategy,experiment_title'})],
  ['old-daphnia',url('https://api.github.com/search/repositories',{q:'"Genome Gazing" "water flea" in:readme'})],
  ...['Cyclops kolensis','Mesocyclops edax','Petromyzon marinus','Oscheius tipulae'].map((name,i)=>['known-'+i,url(ena+'search',{...enaGenome,query:'scientific_name="'+name+'" AND (instrument_platform="PACBIO_SMRT" OR instrument_platform="OXFORD_NANOPORE") AND library_strategy="WGS"',limit:0})])
];

// Check complete reference releases and specific missing source records only.
const refseq=['000/141/845/GCF_000141845.1_ASM14184v1','000/165/425/GCF_000165425.1_ASM16542v1',
  '000/189/635/GCF_000189635.1_JCVI-TTA1-2.2'];
batches.alternatives = [
  ...refseq.map(path=>[path.split('/').pop(),'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/'+path+'/md5checksums.txt']),
  ['paramecium','https://paramecium.i2bc.paris-saclay.fr/download/'],
  ['para-51','https://paramecium.i2bc.paris-saclay.fr/download/Paramecium/tetraurelia/51/'],
  ['ku80-identifiers',url(eutils+'esearch.fcgi',{db:'protein',term:'"Paramecium tetraurelia"[Organism] AND (PTET.51.1.P1140146 OR PTET.51.1.G1140146 OR KU80C)',retmode:'json'})],
  assembly('GCA_025491095.1'),assembly('GCA_019059635.1')
];
batches.landmarks = [
  ['worm-files',url('https://pmc-oa-opendata.s3.amazonaws.com/',{'list-type':2,prefix:'PMC9729473.'})],
  ['worm-geo',url('https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi',{acc:'GSE213886',targ:'all',form:'text',view:'brief'})],
  ['worm-runs',url(ena+'filereport',{...reads,accession:'PRJNA882448'})],
  ['worm-genome','https://api.ncbi.nlm.nih.gov/datasets/v2/genome/taxon/Oscheius%20tipulae/dataset_report'],
  ['small-rna','https://pmc.ncbi.nlm.nih.gov/articles/PMC4858778/'],
  ['small-files',url('https://pmc-oa-opendata.s3.amazonaws.com/',{'list-type':2,prefix:'PMC4858778.'})],
  ['bleph-files',url('https://pmc-oa-opendata.s3.amazonaws.com/',{'list-type':2,prefix:'PMC9942856.'})],
  ['bleph-paper','https://pmc.ncbi.nlm.nih.gov/articles/PMC9942856/'],
  ['bleph-index',url('https://edmond.mpg.de/api/search',{q:'10.17617/3.83',type:'file',per_page:100})],
  ...['SRR7962068','SRR27129953','SRR3185495','SRR3187155'].map(report)
];

batches['reference-pairs']=[
  ...['980/654/785/GCA_980654785.1_ptetraurelia_mac_51_v2.0',
    '980/650/655/GCA_980650655.1_ptetraurelia_mic_51_v1.3',
    '016/584/475/GCA_016584475.1_JCVI_TeTherMIC_3',
    '013/425/905/GCA_013425905.1_ASM1342590v1'].map(p=>[p.split('/').pop(),'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/'+p+'/md5checksums.txt']),
  ['ku-files',url('https://pmc-oa-opendata.s3.amazonaws.com/',{'list-type':2,prefix:'PMC7161955.'})],
  ['worm-assembly',url(ena+'filereport',{...reads,accession:'PRJNA644888'})],
  ['tet-annotation',url(eutils+'efetch.fcgi',{db:'protein',id:'XP_012654321.1,XP_001030237.2',rettype:'gp',retmode:'text'})],
  ['tpb-locus',url(europe+'search',{query:'"TTHERM_000309879" OR ("TPB1" AND "Tetrahymena" AND "annotation")',resultType:'core',format:'json'})],
  ['tgd','https://tetrahymena.org/'],
  ['tet-release','https://www.ciliate.org/index.php/home/downloads'],
  ['tet-uniprot',uniprot('taxonomy_id:5911 AND (gene:TPB1 OR gene:TTHERM_000309879 OR gene:TPB2)')],
  ['ku-paramecium','https://paramecium.i2bc.paris-saclay.fr/'],
  ['ku-site','https://parameciumdb.i2bc.paris-saclay.fr/'],
  ['pfam',url('https://www.ebi.ac.uk/interpro/api/entry/pfam/',{search:'piggybac',page_size:100})],
  ['ku-pfam',url('https://www.ebi.ac.uk/interpro/api/entry/pfam/',{search:'Ku70',page_size:100})],
  ['dfam','https://www.dfam.org/api/families/DF003575703'],
  ['athena',url(eutils+'esearch.fcgi',{db:'nuccore',term:'"Adineta vaga"[Organism] AND (Athena OR retrotransposon OR transposon) AND 1000:30000[SLEN]',retmode:'json',retmax:100})]
];

batches['panel-links']=[
  ['tet-genome','https://tet.ciliate.org/index.php/home/downloads'],
  ['tet-direct','https://tet.ciliate.org/index.php/feature/details/TTHERM_000309879'],
  ...['PMC5238731','PMC5663188','PMC13809458'].map(p=>[p,europe+p+'/fullTextXML']),
  ...['PF07592','PF18758','PF13843','PF02735','PF03730','PF14210'].map(p=>[p,'https://www.ebi.ac.uk/interpro/api/entry/pfam/'+p+'/']),
  ['foldsets','https://ftp.ebi.ac.uk/pub/databases/alphafold/latest/'],
  ['dfam-families',url('https://www.dfam.org/api/families',{name:'Zator',limit:100})],
  ['dfam-piggy',url('https://www.dfam.org/api/families',{name:'piggybac',limit:100})],
  ['dfam-release','https://www.dfam.org/releases/current/families/'],
  ['pfam-release','https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/'],
  ['ku-reference','https://rest.uniprot.org/uniprotkb/P13010.json'],
  ...['UP000000600','UP000009168'].map(p=>[p,url('https://rest.uniprot.org/uniprotkb/stream',{query:'proteome:'+p,format:'tsv',fields:'accession,gene_names,xref_alphafolddb,xref_refseq,fragment,version,sequence_version'})]),
  ...['Paramecium','Tetrahymena'].map(p=>[p,url('https://rest.uniprot.org/proteomes/search',{query:'taxonomy_name:'+p,format:'json',size:100})]),
  ...['XP_001449211.1','XP_012654321.1','XP_001030237.2'].map(id=>[id,url(eutils+'elink.fcgi',{dbfrom:'protein',db:'gene',id,retmode:'json'})])
];

batches['project-links']=['PRJEB40642','PRJEB36817','PRJEB77269','PRJEB73705','PRJEB41162'].flatMap(id=>[
  [id,'https://www.ebi.ac.uk/ena/browser/api/xml/'+id],
  search(id+'-sra',id+'[BioProject]'),
  [id+'-ena',url(ena+'search',{...reads,limit:0,query:'study_accession="'+id+'"'})]
]);
batches['model-links']=[
  ['tet-current','https://tet.ciliate.org/downloads.php'],
  ['tet-genome-files','https://tet.ciliate.org/gne.php'],
  ['pfam-info','https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/relnotes.txt'],
  ['af-list','https://alphafold.ebi.ac.uk/api/proteomes'],
  ['af-bulk','https://ftp.ebi.ac.uk/pub/databases/alphafold/'],
  ['af-archive','https://ftp.ebi.ac.uk/pub/databases/alphafold/v6/'],
  ...['W7XIA7','Q22BD4','A0BLP5','D2Z1K5','D2Z1K6'].map(id=>[id,'https://alphafold.ebi.ac.uk/api/prediction/'+id]),
  ['dfam-piggy','https://www.dfam.org/api/families/DF000002302/sequence'],
  ['pfam-family',url('https://www.ebi.ac.uk/interpro/api/entry/pfam/',{search:'PiggyBac',page_size:50})],
  ['pfam-tnp',url('https://www.ebi.ac.uk/interpro/api/entry/pfam/',{search:'Transposase',page_size:200})],
  ['pfam-dde','https://www.ebi.ac.uk/interpro/api/entry/pfam/PF13843/?annotation=hmm'],
  ['foldseek-release','https://api.github.com/repos/steineggerlab/foldseek/releases/latest']
];
batches['rna-controls']=[
  ['control-elements',url(eutils+'esearch.fcgi',{db:'nuccore',term:'"Adineta vaga"[Organism] AND (Athena[Title] OR Avmar[Title] OR AvPB[Title])',retmode:'json',retmax:100})],
  ['rna-project',url(eutils+'esearch.fcgi',{db:'gds',term:'"Adineta vaga"[Organism] AND (piRNA OR sRNA)',retmode:'json'})],
  ['growth',url(europe+'search',{query:'"Adineta vaga" AND ("housekeeping" OR "reference genes" OR "qPCR")',format:'json',pageSize:40,resultType:'core'})],
  ['rna-geo','https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=PRJNA313073'],
  ['short-project',url(eutils+'efetch.fcgi',{db:'sra',id:'SRR3185495,SRR3187155',retmode:'xml'})],
  ['food',assembly('GCF_000005845.2')[1]],
  ['algal',assembly('GCF_000147415.1')[1]],
  ['v1-proteins',url(eutils+'esearch.fcgi',{db:'protein',term:'"Adineta vaga"[Organism] AND PRJEB1171[BioProject]',retmode:'json'})]
];

batches.replication=[
  ...['Caenorhabditis auricularia','Caenorhabditis parvicauda','Caenorhabditis monodelphis'].map((sp,i)=>['worm-'+i,
    url(ena+'search',{...reads,limit:0,query:'scientific_name="'+sp+'" AND library_strategy="WGS"'})]),
  ...['GCA_980654785.1','GCA_046463895.1','GCA_000513175.1'].map(assembly),
  ['old-ftp','https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/000/513/175/GCA_000513175.1_AMS_PRJEB1171_v1/'],
  ['genes',url(eutils+'esearch.fcgi',{db:'nuccore',term:'"Adineta vaga"[Organism] AND (actin OR hsp70 OR tubulin OR GAPDH OR "histone H3")',retmode:'json'})],
  ['microrna','https://www.mirbase.org/download/CURRENT/mature.fa'],
  ['pi-clusters','https://www.pirnadb.org/download/'],
  ['small-index','https://www.ebi.ac.uk/ena/browser/api/xml/PRJNA313073']
];
batches['family-links']=[
  ...['W7XIA7','Q22BD4','D2Z1K5','D2Z1K6','A0BLP5','Q96EZ8','P10551'].map(id=>[id,'https://rest.uniprot.org/uniprotkb/'+id+'.json']),
  ...['PF13843','PF18758','PF07592','PF02735','PF03730'].map(p=>[p,uniprot('xref:pfam-'+p+' AND reviewed:true')]),
  ['tet-entries',url('https://rest.uniprot.org/uniprotkb/stream',{query:'taxonomy_id:5911 AND (gene:TPB* OR protein_name:piggybac)',format:'tsv',fields:'accession,gene_names,xref_pfam,xref_interpro,xref_alphafolddb,version,sequence_version'})],
  ['piggybac',uniprot('protein_name:piggyBac AND reviewed:true')],
  ['repair',uniprot('gene:XRCC5 AND reviewed:true')],
  ['elements',url('https://www.dfam.org/api/families/DF003575703/sequence',{format:'fasta'})],
  ['af-scope',url('https://storage.googleapis.com/storage/v1/b/public-datasets-deepmind-alphafold/o',{maxResults:10})],
  ['af-download','https://alphafold.ebi.ac.uk/download'],
  ['af-files','https://ftp.ebi.ac.uk/pub/databases/alphafold/v6/README.txt']
];

batches.expressed=[
  ['messages',url(eutils+'esearch.fcgi',{db:'nuccore',term:'"Adineta vaga"[Organism] AND biomol_mrna[PROP] AND 400:8000[SLEN] NOT srcdb_refseq[PROP]',retmode:'json',retmax:100})],
  ['source-paper','https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4858778/fullTextXML'],
  ['adapters',url(eutils+'efetch.fcgi',{db:'sra',id:'SRR3185495,SRR3187155',retmode:'xml'})]
];

batches['trial-context']=[
  ['paper','https://pmc.ncbi.nlm.nih.gov/articles/PMC4858778/'],
  ['attachments',url('https://pmc-oa-opendata.s3.amazonaws.com/',{'list-type':2,prefix:'PMC4858778.'})],
  ['study-samples',url(eutils+'esearch.fcgi',{db:'biosample',term:'PRJNA962496[BioProject]',retmode:'json',retmax:100})],
  ['conditions',url(europe+'search',{query:'"PRJNA962496" OR "PRJNA680543"',format:'json',resultType:'core',pageSize:20})],
  ['project',url(eutils+'efetch.fcgi',{db:'bioproject',id:'962496',retmode:'xml'})],
  ['series',url(eutils+'esearch.fcgi',{db:'gds',term:'PRJNA962496',retmode:'json'})]
];

const shortlist=['SRR31402153','SRR28276970','SRR29644392','SRR29643407','SRR17965731','SRR16121629','SRR30130201','SRR20766634'];
batches['specimen-detail']=[
  ...shortlist.map(id=>[id,url(eutils+'efetch.fcgi',{db:'sra',id,retmode:'xml'})]),
  ...['PRJNA1151129','PRJNA1085839','PRJNA1129552','PRJNA1129553','PRJNA1144221','PRJNA857919','PRJNA767434','PRJNA804956'].flatMap(id=>[
    ['pmc-'+id,url(europe+'search',{query:'"'+id+'"',format:'json',resultType:'core',pageSize:10})],
    ['oa-'+id,url('https://api.openalex.org/works',{search:'"'+id+'"','per-page':10,select:'id,title,doi,publication_date'})]
  ]),
  ...['Ostrinia nubilalis','Lycorma delicatula'].map((name,i)=>['assembly-'+i,url(europe+'search',{query:'"'+name+'" AND ("genome assembly" OR "HiFi")',format:'json',resultType:'core',pageSize:25})])
];

const families=['PF13843','PF18758','PF07592','PF02735','PF03730','PF14210'];
batches['panel-design']=[
  ...families.map(p=>[p,'https://www.ebi.ac.uk/interpro/api/entry/pfam/'+p+'/']),
  ...families.map(p=>['reviewed-'+p,url('https://rest.uniprot.org/uniprotkb/search',{
    query:'xref:pfam-'+p+' AND reviewed:true',format:'tsv',fields:'accession,id,organism_id,length,xref_pfam,xref_alphafolddb,version,sequence_version',size:500})]),
  ['transposase',url('https://www.ebi.ac.uk/interpro/api/entry/pfam/',{search:'piggybac',page_size:50})],
  ['ku',url('https://www.ebi.ac.uk/interpro/api/entry/pfam/',{search:'Ku70',page_size:50})],
  ['seed-info','https://www.ebi.ac.uk/interpro/api/entry/pfam/PF13843/?annotation=alignment:seed'],
  ['hmm-info','https://www.ebi.ac.uk/interpro/api/entry/pfam/PF13843/?annotation=hmm'],
  ['foldseek-release','https://api.github.com/repos/steineggerlab/foldseek/releases/latest'],
  ['dfam-info','https://www.dfam.org/api/families/DF003575703'],
  ['dfam-sequence',url('https://www.dfam.org/api/families/DF003575703/sequence',{format:'fasta'})],
  ['dfam-piggy',url('https://www.dfam.org/api/families',{name:'piggybac',limit:100})],
  ...['UP000683925','UP000688137','UP001701489','UP001701514'].map(id=>[id,'https://rest.uniprot.org/proteomes/'+id+'.json']),
  ...['GCA_025491095.1','GCA_019059635.1'].map(assembly)
];

const familiesForLock=['PF13843','PF18758','PF07592','PF02735','PF03730','PF03731'];
batches['reference-lock']=[
  ['pfam-index','https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/'],
  ['pfam-md5','https://ftp.ebi.ac.uk/pub/databases/Pfam/current_release/md5_checksums'],
  ['pfam-versions','https://ftp.ebi.ac.uk/pub/databases/Pfam/releases/'],
  ['foldseek-check','https://api.github.com/repos/steineggerlab/foldseek/releases/tags/11-b853a93'],
  ['ku80',url('https://rest.uniprot.org/uniprotkb/search',{query:'gene:XRCC5 AND reviewed:true',fields:'accession,gene_names,xref_pfam,xref_alphafolddb,version,sequence_version',format:'tsv',size:30})],
  ['moth',url('https://rest.uniprot.org/uniprotkb/search',{query:'(organism_name:"Trichoplusia ni") AND (protein_name:piggybac OR gene:piggybac)',fields:'accession,gene_names,protein_name,xref_pfam,xref_alphafolddb,version,sequence_version',format:'tsv',size:50})],
  ...familiesForLock.map(id=>[id,url('https://rest.uniprot.org/uniprotkb/search',{query:'xref:pfam-'+id+' AND fragment:false AND NOT taxonomy_id:5878 AND NOT taxonomy_id:5905 AND NOT taxonomy_id:10190',format:'tsv',fields:'accession,id,organism_id,length,xref_pfam,xref_alphafolddb,version,sequence_version',size:100})]),
  ...['UP000683925','UP000688137','UP001701489','UP001701514'].map(id=>[id,url('https://rest.uniprot.org/uniprotkb/stream',{query:'proteome:'+id,format:'fasta'})])
];

batches['outgroup-files']=[
  ...['025/491/095/GCA_025491095.1_ASM2549109v1','019/059/635/GCA_019059635.1_ASM1905963v1'].map((path,i)=>
    ['manifest-'+i,'https://ftp.ncbi.nlm.nih.gov/genomes/all/GCA/'+path+'/md5checksums.txt']),
  ...[1857775,360698].flatMap(id=>[
    ['proteomes-'+id,url('https://rest.uniprot.org/proteomes/search',{query:'taxonomy_id:'+id,format:'json',size:50})],
    ['protein-'+id,url(eutils+'esearch.fcgi',{db:'protein',term:'txid'+id+'[Organism:exp]',retmode:'json',retmax:5})]
  ]),
  ['ifp2',url(eutils+'efetch.fcgi',{db:'nuccore',id:'M67564.1',rettype:'gb',retmode:'text'})],
  ['mobile',url(eutils+'esearch.fcgi',{db:'protein',term:'"Trichoplusia ni"[Organism] AND (IFP2 OR "piggyBac transposase")',retmode:'json',retmax:30})],
  ['ifp2-paper',url(europe+'search',{query:'"IFP2" AND "piggyBac" AND "Trichoplusia"',format:'json',resultType:'core',pageSize:10})]
];

batches['outgroup-annotations']=[
  ['moth-proteins',url(eutils+'efetch.fcgi',{db:'protein',id:'1321390693,1877782500,1877782499,1877782492,1877782491,23963668',rettype:'gp',retmode:'text'})],
  ...['Brachionus asplanchnoidis','Proales similis'].flatMap((name,i)=>[
    ['pmc-'+i,url(europe+'search',{query:'"'+name+'" AND (genome OR annotation) AND (data OR accession)',format:'json',resultType:'core',pageSize:15})],
    ['deposits-'+i,url('https://api.datacite.org/dois',{query:'"'+name+'" AND (assembly OR proteome OR annotation OR genome)','page[size]':30})],
    ['zenodo-'+i,url('https://zenodo.org/api/records',{q:'"'+name+'" AND (genome OR annotation)',size:25})],
    ['dryad-'+i,url('https://datadryad.org/api/v2/search',{q:'"'+name+'"',per_page:20})]
  ])
];

batches['outgroup-records']=[
  ['stelzer','https://zenodo.org/api/records/10912388'],
  ['comparison','https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11954553/fullTextXML'],
  ['comparison-pmc','https://pmc.ncbi.nlm.nih.gov/articles/PMC11954553/'],
  ['comparative-annotations',url('https://api.datacite.org/dois',{query:'"Comparing Small and Large Genomes Within Monogonont Rotifers"','page[size]':10})],
  ['mobile-origin',url(eutils+'efetch.fcgi',{db:'nuccore',id:'J04364.2',rettype:'gb',retmode:'text'})]
];
