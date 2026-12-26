// Can the rules see both forms at the depth of the animals? The founding culture of A. vaga is cut into two sets of molecules
// that share none, one to find the sites and one to decide, each as shallow as an animal. The right answer is known: both forms.
// usage: node power.mjs <samtools> <working directory> <group> <molecules on each copy to find> <to decide> <part/parts>
//        node power.mjs sum <output ...>
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { readAll } from '../two-forms/src/reads.js';
import { molecules, findSites, readSite } from './src/place.js';
import { lock, decide } from './src/decide.js';
import { LIMITS } from './src/rules.js';

if (process.argv[2] === 'sum') {
  const all = process.argv.slice(3).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
  // All loci as one animal, and then as poorer animals that hold only a fiftieth of them each.
  const animal = (label, sites) => ({ label, group: 'VAGA', role: 'trial', third: 0, density: 1, sites });
  const { animals: [{ loci, ...whole }, ...poor] } = decide({ animals: [animal('all', all), ...Array.from({ length: 50 }, (_, i) => animal(`${i}`, all.filter((_, j) => j % 50 === i)))] });
  console.log(whole);
  const n = {};
  for (const { result } of poor) n[result] = (n[result] ?? 0) + 1;
  console.log('fiftieths:', n);
} else {
  const [samtools, dir, group, find, decide, part] = process.argv.slice(2);
  const [mine, of] = part.split('/').map(Number);
  const { contigs, perCopy, typical } = JSON.parse(readFileSync(join(dir, `look-${group}-a.json`), 'utf8'));
  const [toFind, toDecide] = [find, decide].map((n) => Number(n) / perCopy);
  const place = (name) => { let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 2 ** 32; };
  const chunks = contigs.filter((c) => c.own).flatMap((c) => Array.from({ length: Math.ceil(c.length / LIMITS.chunk) }, (_, i) =>
    ({ contig: c.name, start: i * LIMITS.chunk, stop: Math.min(c.length, (i + 1) * LIMITS.chunk) }))).filter((_, i) => i % of === mine - 1);
  for (const region of chunks) {
    const sam = join(dir, `power-${find}-${decide}-${mine}.sam`);
    execFileSync(samtools, ['view', '-o', sam, join(dir, `${group}-a.bam`), `${region.contig}:${region.start + 1}-${region.stop}`]);
    const reads = (await readAll(sam)).get(region.contig) ?? [];
    rmSync(sam);
    const all = molecules(reads).molecules;
    const [first, second] = [all.filter((m) => place(m.name) < toFind), all.filter((m) => place(m.name) >= 1 - toDecide)];
    const sites = lock(await findSites({ all: first, region, typical: typical * toFind, fasta: join(dir, `${group}.fa`) }));
    for (const site of sites) {
      const seen = readSite(second, site);
      console.log(JSON.stringify({ site: { kind: site.kind, contig: site.contig, pos: site.pos, end: site.end, len: site.len, pooled: site.pooled, tally: site.tally }, seen: { tally: seen.tally, linked: seen.linked } }));
    }
  }
}
