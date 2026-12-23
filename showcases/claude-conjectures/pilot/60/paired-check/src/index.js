import { definePlugin, field, output } from '@liatir/api';
import { createReadStream } from 'node:fs';
import { mkdtemp, stat, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import { runTool } from '../../plugin/src/tools.js';

const labels = ['D5C3-45','D5C3-81','H3C4-68','H3C4-133'];
const plugin = definePlugin({
  inputs: {
    stage: field.string({ label:'fixture, three or four', required:true }),
    t45: field.file({label:labels[0],accept:['bam']}),
    t81: field.file({label:labels[1],accept:['bam']}),
    c68: field.file({label:labels[2],accept:['bam']}),
    c133: field.file({label:labels[3],accept:['bam']})
  },
  outputs: {
    report: output.file({label:'Regional statistics',ext:['json']}),
    windows: output.file({label:'Window statistics',ext:['tsv']})
  }
});

const contig = 'CP075497.1', length = 13893210, width = 100000;
const code = new Int8Array(256).fill(-1);
for (let i=0;i<4;i++) code['ACGT'.charCodeAt(i)] = i;
function ensure(ok, text) {
  if (!ok) throw new Error(text);
}

function sample(name, size) {
  return { name, size, counts:new Uint16Array(size*8), records:0, eligible:0, acceptedBases:0 };
}

function add(s, line) {
  const x = line.split('\t', 11);
  const flag=Number(x[1]), pos=Number(x[3])-1, mapq=Number(x[4]);
  const seq=x[9], qual=x[10];
  s.records++;
  ensure(x.length === 11 && x[2]===contig && Number.isInteger(flag) && Number.isInteger(pos), 'Bad alignment');
  if ((flag & 67)!==67 || (flag & 0xf0c) || mapq<30 || mapq===255 || x[5]!==seq.length+'M') return;
  ensure(pos>=0 && pos+seq.length<=s.size && qual.length===seq.length, 'Alignment outside reference');
  s.eligible++;
  for (let i=10;i<seq.length-10;i++) {
    if (qual.charCodeAt(i)<63) continue;
    const c=code[seq.charCodeAt(i)];
    if (c<0) continue;
    const idx=8*(pos+i)+(flag & 16 ? 4 : 0)+c;
    ensure(s.counts[idx]<65535,'Depth overflow');
    s.counts[idx]++;
    s.acceptedBases++;
  }
}

async function extract(Liatir, path, name, dir) {
  const bam=await stat(path);
  ensure(basename(path)===name+'.bam' && bam.size>0,'Unexpected input file for '+name);
  const out=join(dir, name+'.sam');
  const args=['view','-f','67','-F','3852','-q','30','--no-PG','-h','-o',out,path,contig];
  const cmd=await runTool(Liatir,'samtools',args,{label:'First mates '+name});
  const s=sample(name,length);
  const sha=createHash('sha256');
  const stream=createReadStream(out,{highWaterMark:1<<20});
  const lines=createInterface({input:stream,crlfDelay:Infinity});
  stream.on('data',chunk=>sha.update(chunk));
  let chromosome=false;
  const groups=[];
  for await (const line of lines) {
    if (line.startsWith('@')) {
      const fields=line.split('\t');
      if (fields[0]==='@SQ' && fields.includes('SN:'+contig)) chromosome=fields.includes('LN:'+length);
      if (fields[0]==='@RG') groups.push(...fields.filter(x=>x.startsWith('SM:')));
    } else add(s,line);
  }
  ensure(chromosome && groups.length===1 && groups[0]==='SM:'+name,'Incorrect chromosome or sample');
  ensure(s.eligible>0 && s.acceptedBases>0 && (await stat(path)).size===bam.size,'Empty or changed input');
  s.source={bytes:bam.size, samSha256:sha.digest('hex'), args:args.map(a=>a===out?'OUTPUT':a===path?basename(path):a), seconds:cmd.record.seconds};
  await unlink(out);
  return s;
}

function depth(c,p) {
  return c[p]+c[p+1]+c[p+2]+c[p+3]+c[p+4]+c[p+5]+c[p+6]+c[p+7];
}

function setMedian(s, span) {
  const means=[];
  for (let start=0;start<s.size;start+=span) {
    const end=Math.min(start+span,s.size);
    let bases=0;
    for (let i=start;i<end;i++) bases+=depth(s.counts,i*8);
    means.push(bases/(end-start));
  }
  means.sort((a,b)=>a-b);
  const n=means.length;
  s.median=(means[(n-1)>>1]+means[n>>1])/2;
  ensure(s.median>=4,'Insufficient median depth');
}

function measure(samples,start,end) {
  const alleles=samples.map(()=>[0,0,0,0]);
  const totals=samples.map(()=>0), sums=samples.map(()=>0), d=samples.map(()=>0);
  let usable=0, same=0, opposite=0, unresolved=0, markers=0;
  let restricted=0, confirmSame=0, confirmOpposite=0, confirmUnresolved=0;
  for (let p=start*8;p<end*8;p+=8) {
    let ok=true;
    for (let k=0;k<samples.length;k++) {
      const s=samples[k];
      d[k]=depth(s.counts,p);
      totals[k]+=d[k];
      if (d[k]<Math.max(2,s.median*0.5) || d[k]>s.median*2) ok=false;
    }
    if (!ok) continue;
    usable++;
    for (let k=0;k<samples.length;k++) {
      const a=alleles[k],c=samples[k].counts;
      let equal=0;
      for (let i=0;i<4;i++) {
        a[i]=c[p+i]+c[p+4+i];
        equal+=a[i]*(a[i]-1);
      }
      sums[k]+=1-equal/(d[k]*(d[k]-1));
    }
    let first=-1, second=-1, count=0;
    const c=samples[2].counts;
    for (let i=0;i<4;i++) {
      if (alleles[2][i]*10<3*d[2] || c[p+i]<2 || c[p+i+4]<2) continue;
      if (!count) first=i;
      else second=i;
      count++;
    }
    if (count!==2 || (alleles[2][first]+alleles[2][second])*100<98*d[2]) continue;
    markers++;
    const call=k=>alleles[k][first]*100>=95*d[k]?1:alleles[k][second]*100>=95*d[k]?2:0;
    const a=call(0), b=call(1);
    if (!a || !b) unresolved++;
    else if (a===b) same++;
    else opposite++;
    if (samples.length===4) {
      const h=samples[3].counts;
      if ([first,second].every(i=>alleles[3][i]*10>=3*d[3] && h[p+i]>=2 && h[p+i+4]>=2)
        && (alleles[3][first]+alleles[3][second])*100>=98*d[3]) {
        restricted++;
        if (!a || !b) confirmUnresolved++;
        else if (a===b) confirmSame++;
        else confirmOpposite++;
      }
    }
  }
  ensure(same+opposite+unresolved===markers,'Counting failure');
  const record={start,end,usable,markers,same,opposite,unresolved};
  if (samples.length===4) Object.assign(record,{restricted,confirmSame,confirmOpposite,confirmUnresolved});
  for (let k=0;k<samples.length;k++) {
    record['depth_'+samples[k].name]=totals[k]/(end-start);
    record['discordance_'+samples[k].name]=usable ? sums[k]/usable : null;
  }
  return record;
}

function fixture() {
  const samples=labels.map(name=>sample(name,21));
  for (const [j,s] of samples.entries()) {
    for (let i=0;i<s.size;i++) {
      for (let k=0;k<20;k++) {
        const base=(j>=2 || i===2) && k>=10 || (j===1 && i===1) ? 1:0;
        s.counts[8*i+base+4*(k%2)]++;
      }
    }
    setMedian(s,7);
  }
  const parse=sample('check',21);
  const row='test\t67\t'+contig+'\t1\t35\t21M\t=\t1\t21\t'+'A'.repeat(21)+'\t'+'I'.repeat(21);
  add(parse,row);
  add(parse,row.replace('\t67\t','\t1091\t'));
  add(parse,row.replace('\t67\t','\t131\t'));
  add(parse,row.replace('I'.repeat(21),'!'.repeat(21)));
  ensure(parse.acceptedBases===1 && parse.counts[80]===1,'Filter failure');
  const r=measure(samples,0,21);
  ensure(r.markers===21 && r.same===19 && r.opposite===1 && r.unresolved===1 &&
    r.confirmSame===19 && Math.abs(r['discordance_H3C4-68']-10/19)<1e-10,'Artificial contrast failed');
  return samples;
}

export default plugin.main(async ({ input, Liatir }) => {
  const test=input.stage==='fixture';
  ensure(test || ['three','four'].includes(input.stage),'Invalid stage');
  const data=test ? fixture() : [];
  if (!test) {
    const files=[input.t45,input.t81,input.c68,input.c133].slice(0,input.stage==='four'?4:3);
    ensure(files.every((f,k)=>f && basename(f)===labels[k]+'.bam'),'BAM labels or stages disagree');
    const dir=await mkdtemp(join(tmpdir(),'line60-check-'));
    for (const [i,f] of files.entries()) {
      const s=await extract(Liatir,f,labels[i],dir);
      setMedian(s,width);
      data.push(s);
    }
    await rmdir(dir);
  }
  const size=data[0].size;
  const span=test?7:3150000;
  const regions={left:measure(data,0,span),middle:measure(data,span,size-span),right:measure(data,size-span,size)};
  const windows=[];
  for (let p=0;p<size;p+=width) windows.push(measure(data,p,Math.min(size,p+width)));
  const header=Object.keys(windows[0]);
  const table=[header.join('\t'),...windows.map(r=>header.map(k=>r[k]??'NA').join('\t'))].join('\n')+'\n';
  const report={stage:input.stage, regions, libraries:data.map(({ counts,...s })=>s)};
  return { report:{fileName:'regions.json',content:JSON.stringify(report,null,2)+'\n'},
    windows:{fileName:'windows.tsv',content:table} };
});
