// Artificial data only. No subject records or reference files are used here.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = process.argv[2];
mkdirSync(dir,{recursive:true});
const save = (key,lines,raw = false) => {
  const data = lines.join('\n') + '\n';
  writeFileSync(join(dir,key+'.bin'),raw ? data : gzipSync(data));
};
let state = 1304;
function random(n) {
  return Array.from({length:n}, () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return 'ACGT'[state >>> 30];
  }).join('');
}
const rc = s => [...s].reverse().map(c => 'TGCA'['ACGT'.indexOf(c)]).join('');
const chrom = 'chr1', models = [], repeats = [], transcripts = [], groups = ['symbol\tgene_group_id'];
const rows = ['##reference=artificial-304','##contig=<ID=chr1,length=50000>',
  '#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO'];
function gene(i,kind = 'protein_coding') {
  models.push([chrom,'test','gene',i*1000+1,i*1000+800,'.','+','.',
    'gene_id "G'+i+'"; gene_type "'+kind+'";'].join('\t'));
}
function fasta(i,seq) {
  transcripts.push('>T'+i+'|G'+i+'|PRIVATE304TEST',seq);
}
for (let i=1; i<=9; i++) {
  const base = i*1000, name = 'SYNTHETIC304_'+i;
  gene(i);
  groups.push(name+'\t'+(i===4 ? 1 : i));
  const arm = random(80);
  const seq = random(10)+arm+random(130)+rc(arm)+random(30);
  const minus = i === 2;
  const exons = i===3 ? [[0,330]] : [[0,110],[310,420],[620,730]];
  for (const [x,y] of exons) {
    models.push([chrom,'test','exon',base+x+1,base+y,'.',minus?'-':'+','.',
      'gene_id "G'+i+'"; transcript_id "T'+i+'"; gene_name "'+name+'";'].join('\t'));
  }
  if (i!==3) {
    for (const [x,strand] of [[minus ? 640 : 10,'+'],[minus ? 30 : 620,'C']])
      repeats.push([100,0,0,0,chrom,base+x+1,base+x+80,'(0)',strand,'AluTest','SINE/Alu'].join(' '));
  }
  fasta(i,seq);
  let copy = seq;
  if (i===2) copy = rc(seq);
  if (i===4) copy = seq.slice(0,110) + random(200) + seq.slice(110,220) + random(200) + seq.slice(220);
  if (i===5) copy = seq.slice(98,122);
  if (i===6) { gene(10); fasta(10,seq); }
  if (i===7) { gene(11,'processed_pseudogene'); fasta(11,seq); }
  if (i===8) copy = seq.slice(0,210);
  const ins = i!==9;
  const info = (ins?'I':'D')+'TYPE_N=PSD;SRC_GENE='+name+';NB_EXONS='+(i>=8?1:2);
  rows.push([chrom,20000+i*1000,'PRIVATE304TEST',ins?'A':'A'+copy,ins?'A'+copy:'A','.', 'PASS',info].join('\t'));
}
save('annotations',rows);
save('invalid',[...rows,'PRIVATE304TEST']);
save('models',models);
save('transcripts',transcripts);
save('repeats',repeats);
save('groups',groups,true);
save('sizes',['chr1\t50000'],true);
save('blocks',['0\tchr1\t27950\t28050']);
for (const name of ['forward','reverse'])
  save(name,['chain 1 chr1 50000 + 0 50000 chr1 50000 - 0 50000 1','50000']);
