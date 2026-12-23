// Presentation only. All measurements are exported by the Liatir Plugin.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../../../validation/60/paired-check/', import.meta.url);
const stage = process.argv[2] ?? 'three';
if (!['three','four'].includes(stage)) throw new Error('Expected three or four');
const [header,...lines] = readFileSync(new URL(stage+'-windows.tsv',dir),'utf8').trim().split(/\r?\n/);
const fields = header.split('\t');
const rows = lines.map(l=>Object.fromEntries(l.split('\t').map((v,i)=>[fields[i], Number(v)])));
if (rows.length!==139 || rows.at(-1).end!==13893210) throw new Error('Missing chromosome windows');
const colors=['#006960','#00736C','#71449A','#71449A'];
const labs=['D5C3-45','D5C3-81','H3C4-68','H3C4-133'].slice(0,stage==='four'?4:3);
const zoom=165+labs.length*110;
const out=[
  '<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="'+(zoom+270)+'" viewBox="0 0 1160 '+(zoom+270)+'" font-family="Arial, Helvetica, sans-serif">',
  '<title>Chromosome 6 in Adineta vaga</title>',
  '<desc>Both D5C3 time points have a similar drop in diversity near the left end. The first 100 kb retain high diversity. The comparison line lacks this drop.</desc>',
  '<rect width="100%" height="100%" fill="#ffffff"/>'
];
const n=x=>Math.round(x*100)/100;
function text(x,y,s,size=14,weight=400,fill='#30485b',anchor='start') {
  out.push('<text x="'+n(x)+'" y="'+n(y)+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="'+weight+'" fill="'+fill+'">'+s+'</text>');
}
function line(x1,y1,x2,y2,stroke) {
  out.push('<path d="M'+n(x1)+' '+n(y1)+'L'+n(x2)+' '+n(y2)+'" stroke="'+stroke+'" fill="none"/>');
}
function rect(x,y,w,h,fill) {
  out.push('<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" fill="'+fill+'"/>');
}
text(38,36,'LIATIR    /    ADINETA VAGA     •     CHROMOSOME 6',14,700,'#006960');
text(38,76,'Both D5C3 samples show a local drop in DNA variation',30,700,'#102939');
text(38,104,'Probability that two reads disagree at a shared position, averaged over eligible positions in each 100,000-base window.',16);
const max = Math.max(0.016,...rows.flatMap(r=>labs.map(l=>r['discordance_'+l])));
const ymax=Math.ceil(max*200)/200;
const x=221,w=895;
for (const [i,lab] of labs.entries()) {
  const y=130+110*i, c=colors[i], panel=84;
  rect(x,y,w, panel,'#f5f7fa');
  rect(x,y,w*3150000/13893210,panel,'#dcf3ed');
  rect(x,y,w*100000/13893210,panel,'#ffe0b6');
  text(38,y+34,lab.split('-')[0],20,700,c);
  text(38,y+57,'Generation '+lab.split('-')[1]);
  for (const tick of [0,ymax/2,ymax]) {
    const pos=y+panel-panel*tick/ymax;
    line(x,pos,x+w,pos,'#d7e1e6');
    text(x-12,pos+5,(tick*100).toFixed(1)+'%',13,400,'#425867','end');
  }
  const pts=rows.map(r=>n(x+w*(r.start+r.end)/2/13893210)+','+n(y+panel*(1-r['discordance_'+lab]/ymax)));
  out.push('<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+c+'" stroke-linejoin="round" stroke-width="2.1"/>');
}
for (const tick of [0,3.15,6,9,12,13.89321]) text(x+w*tick/13.89321,zoom-33,tick===13.89321?'13.89':String(tick),14,400,'#40586B','middle');
text(38,zoom-33,'Position (Mb)',14,700);
text(38,zoom+12,'Detail of the first 3.6 million bases',21,700,'#102939');
text(38,zoom+39,'Share of comparison markers with the same base at 95% or more in both D5C3 samples. The first window is highlighted.',15);
const step=w/36;
rect(x,zoom+57,step,100,'#ffe0b6');
for (const tick of [0,50,100]) {
  line(x,zoom+157-tick,x+w,zoom+157-tick,'#d7e1e6');
  text(x-12,zoom+162-tick,tick+'%',13,400,'#425867','end');
}
for (const [i,row] of rows.slice(0,36).entries()) {
  const v=stage==='four'?row.confirmSame/row.restricted:row.same/row.markers;
  if (!Number.isFinite(v)) throw new Error('Missing comparison markers in detail');
  rect(x+i*step+1,zoom+157-v*100,step-2,v*100,'#006960');
  if (i===0) text(x+step/2,zoom+148,n(v*100)+'%',13,700,'#74330c','middle');
}
for(const t of [0,1,2,3,3.6])text(x+t*step*10,zoom+180,String(t),14,400,'#40586B','middle');
text(38,zoom+180,'Position (Mb)',14,700);
text(38,zoom+218,'Green shading marks the published 0–3.15 Mb interval. The short final window ends at 13,893,210 bases. Mb = million bases.',14);
text(38,zoom+242,'Secondary analysis   •   '+(stage==='four'?'Both H3C4 samples define comparison markers':'H3C4 generation 68 defines comparison markers')+'   •   CP075497.1   •   Segment excision remains untested.',14);
out.push('</svg>');
writeFileSync(new URL(stage+'-chromosome.svg',dir),out.join('\n')+'\n');
