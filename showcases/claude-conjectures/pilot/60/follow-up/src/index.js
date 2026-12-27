import { join, isAbsolute } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { definePlugin, field, output } from '@liatir/api';
import { collect, url } from './request.js';
import { expand } from './records.js';
import { execFileSync } from 'node:child_process';
import analysis from './review.json' with { type: 'json' };

const inputs = {
  point: field.string({ label: 'Named source group or review', required: true }),
  scratch: field.string({ label: 'Absolute evidence directory for this run', required: true })
};
const outputs = { record: output.file({ label: 'Request record and overlap review index', ext: ['json'] }) };
const queries = {
  animals: ['"programmed DNA elimination" AND "long reads" AND "internal"','"Daphnia" AND "DNA elimination"','"bdelloid" AND "excision" AND "single animal"'],
  enzymes: ['"bdelloid" AND "DNA elimination" AND transposase','"PiggyMac" AND "Paramecium"','"Tetrahymena" AND ("Tpb1" OR "Tpb2")','"Ku80c" AND Paramecium'],
  rna: ['"Adineta vaga" AND "DNA elimination" AND "RNA"','"bdelloid" AND "small RNA" AND "transposons"','"PRJNA1142504" AND "Adineta"']
};
const git = 'https://api.github.com/repos/rpinho/claude-conjectures';
const works = 'https://api.openalex.org/works';
const pmc = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
function requests(point) {
  if (point === 'common') return [
    ['conjecture','https://conjectures.claude.com/genome-gazing/60'],
    ['audit',git + '/commits/HEAD'], ['tree',git + '/git/trees/HEAD?recursive=1'],
    ['software',url('https://api.github.com/search/repositories',{q:'"Adineta" "excision" in:readme'})],
    ['theses',url(works,{search:'"bdelloid" AND "DNA elimination"',filter:'type:dissertation','per-page':50})]
  ];
  if (!Object.hasOwn(queries, point)) throw Error('Unknown group');
  return queries[point].flatMap((q,i) => [
    ['pmc-' + i,url(pmc,{query:q,format:'json',resultType:'core',pageSize:50})],
    ['oa-' + i,url(works,{search:q,'per-page':50,select:'id,doi,title,publication_date,type,updated_date,primary_location'})]
  ]);
}

export default definePlugin({ inputs, outputs }).main(async ({ input }) => {
  const { point, scratch } = input;
  if (!isAbsolute(scratch)) throw Error('Absolute scratch required');
  if (['review','screening','accessions','versions-check','coverage'].includes(point)) {
    const dir = join(scratch,point);
    await mkdir(dir);
    const scripts = {review:['review','recount'], screening:['screening','check-screen'], accessions:['accessions','check-accessions'], 'versions-check':['versions'], coverage:['coverage']};
    for (const script of scripts[point]) {
      const file = script + '.py';
      const code = analysis[file];
      const path = join(dir,file);
      await writeFile(path,code);
      execFileSync('python3',['-I', path], { cwd: dir, timeout: 240000 });
    }
    const content = await readFile(join(dir,'index.json'),'utf8');
    return { record: { fileName: 'review.json', content } };
  }
  const read = (group,file) => readFile(join(scratch,group,file),'utf8');
  const extra = await expand(point,read);
  const batch = extra.length ? extra : requests(point);
  await mkdir(scratch, { recursive: true });
  const dir = join(scratch, point);
  const rows = await collect(dir, batch);
  const index = {};
  for (const [label] of batch) {
    const row = rows.findLast(r => r.label === label);
    if (row.status !== 200 || !row.size) { index[label] = { unavailable: true }; continue; }
    const body = await readFile(join(dir, row.file), 'utf8');
    if (label === 'conjecture' || extra.length) { index[label] = { review: row.file }; continue; }
    try {
      const v = JSON.parse(body);
      if (label === 'audit') index[label] = { commit: v.sha, tree: v.commit.tree.sha, at: v.commit.committer.date };
      else if (label === 'tree') index[label] = { tree: v.sha, truncated: v.truncated,
        paths: v.tree.filter(x => /(?:^|[^0-9])0?60(?:[^0-9]|$)|rotifer|bdelloid|adineta/i.test(x.path)) };
      else {
        const hits = v.resultList?.result ?? v.results ?? v.items;
        const total = v.hitCount ?? v.meta?.count ?? v.total_count;
        if (!Array.isArray(hits) || !Number.isInteger(total)) throw Error('Response schema');
        index[label] = { total, more: total > hits.length, hits: hits.map(h => ({
          id: h.doi || h.id, title: h.title || h.full_name, date: h.firstPublicationDate || h.publication_date || h.updated_at,
          type: h.type || h.pubTypeList?.pubType
        })) };
      }
    } catch { index[label] = { unreadable: true }; }
  }
  const content = JSON.stringify({ point, rows, index }, null, 2) + '\n';
  await writeFile(join(dir, 'index.json'), content);
  return { record: { fileName: point + '.json', content } };
});
