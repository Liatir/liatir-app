// Same denominator and match as single-animals/known.mjs. Save individual matches for the exact-join check.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { both } from '../../two-forms/src/verdict.js';
import { wordsOf } from '../../two-forms/src/words.js';
import { LIMITS } from '../../single-animals/src/rules.js';

const published = file => JSON.parse(gunzipSync(readFileSync(file)));
const table = path => {
  const [header,...lines] = readFileSync(path,'utf8').trim().split(/\r?\n/).map(x=>x.split('\t'));
  return lines.map(row=>Object.fromEntries(header.map((h,i)=>[h,h==='kind'?row[i]:Number(row[i])])));
};
export function checkKnown(pilot, dir, parts) {
  const reference=new Map();
  for (const test of ['two-forms','other-lines','one-copy']) {
    const path=join(pilot,test,'results');
    const {loci,qualified}=published(join(path,'sites.json.gz'));
    const first=test==='two-forms';
    const counts=first?table(join(path,'count-ancestor.tsv')):published(join(path,'count-ancestor.json.gz')).counts;
    const valid=new Set(counts.filter(c=>c.kind==='candidate'&&both(c,false)).map(c=>first?c.start:c.pos));
    for (const s of loci??qualified) {
      if (s.pos===13321529 || s.kind!=='candidate' || (!first&&!s.represents) || !valid.has(s.pos)) continue;
      reference.set((s.contig??'CP075497.1')+':'+s.pos,s);
    }
  }
  const eligible=[...reference].filter(([,s])=>[s.L,s.R].every(c=>c.with/c.n<=LIMITS.maxRare));
  const candidates=[];
  for (let i=1;i<=parts;i++) {
    const data=JSON.parse(readFileSync(join(dir,'sites-VAGA-a-'+i+'.json')));
    if (data.synthetic || data.part!==i+'/'+parts || data.animal!=='VAGA-a') throw Error('Wrong discovery input');
    for (const site of data.sites) {
      if (site.kind==='candidate'&&!site.reasons.length) candidates.push({site,words:wordsOf(site.segment,LIMITS.segmentWord)});
    }
  }
  const hits=[];
  for (const [id,s] of eligible) {
    const words=wordsOf(s.segment,LIMITS.segmentWord);
    const matches=candidates.filter(x=>Math.abs(x.site.len-s.len)<=0.2*s.len &&
      [...words].filter(w=>x.words.has(w)).length>=0.5*words.size);
    hits.push({id,matches:matches.map(x=>[x.site.contig,x.site.pos,x.site.end])});
  }
  const found=hits.filter(h=>h.matches.length).length;
  return {eligible:hits.length,found,pass:hits.length===58&&found>=47,hits};
}
