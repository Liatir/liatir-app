import { scan, add, check } from './read.js';

export async function fasta(path, visit) {
  let id, gene, seq = '';
  await scan(path, line => {
    if (line[0] !== '>') {
      seq += line;
      return;
    }
    if (id) visit(id, gene, seq);
    [id,gene] = line.slice(1).split('|',2);
    seq = '';
  });
  if (id) visit(id, gene, seq);
}

const bin = x => Math.floor(x / 16384);
function indexExon(index, exon) {
  for (let b = bin(exon.x); b <= bin(exon.y-1); b++) add(index, b, exon);
}

export async function models(input, rows, spans) {
  const wanted = new Set(rows.map(r => r.label));
  const byId = new Map(), byLabel = new Map(), pseudo = new Set(), index = new Map();
  await scan(input.models, line => {
    if (line[0] === '#') return;
    const f = line.split('\t');
    const [chrom,,kind,start,end,,strand,,attrs] = f;
    if (kind === 'gene' && attrs.includes('pseudogene')) {
      const type = /gene_type "([^"]+)"/.exec(attrs)?.[1];
      if (!type?.includes('pseudogene')) return;
      pseudo.add(/gene_id "([^"]+)"/.exec(attrs)[1]);
      if (/(^|_)processed_pseudogene$/.test(type)) {
        for (const r of spans.get(chrom) || []) {
          if (r.span.x < +end && r.span.y > +start-1) r.nearPseudo = true;
        }
      }
      return;
    }
    if (kind !== 'exon') return;
    const label = /gene_name "([^"]+)"/.exec(attrs)?.[1];
    if (!wanted.has(label)) return;
    const id = /transcript_id "([^"]+)"/.exec(attrs)[1];
    if (!byId.has(id)) {
      const t = { chrom, strand, exons:[], label, gene:/gene_id "([^"]+)"/.exec(attrs)[1] };
      byId.set(id,t);
      add(byLabel,label,t);
    }
    const exon = { x:+start-1, y:+end, alus:[] };
    byId.get(id).exons.push(exon);
    if (!index.has(chrom)) index.set(chrom, new Map());
    indexExon(index.get(chrom), exon);
  });
  let aluCount = 0;
  await scan(input.repeats, line => {
    if (!line.includes('SINE/Alu')) return;
    const f = line.trim().split(/\s+/);
    if (f[10] !== 'SINE/Alu') return;
    aluCount++;
    const bins = index.get(f[4]);
    if (!bins) return;
    const x = +f[5]-1, y = +f[6];
    for (let b = bin(x); b <= bin(y-1); b++) {
      for (const e of bins.get(b) || []) {
        const a = Math.max(x,e.x), z = Math.min(y,e.y);
        if (z-a >= 50 && bin(a) === b) e.alus.push({ x:a, y:z, reverse:f[8] === 'C' });
      }
    }
  });
  check(aluCount > 0 && byId.size && pseudo.size, 'Reference schema mismatch');
  await fasta(input.transcripts, (id,gene,seq) => {
    const t = byId.get(id);
    if (!t || gene !== t.gene) return;
    const minus = t.strand === '-';
    t.exons.sort((a,b) => minus ? b.x-a.x : a.x-b.x);
    t.alus = [];
    let offset = 0;
    for (const e of t.exons) {
      e.offset = offset;
      for (const arm of e.alus) {
        const a = offset + (minus ? e.y-arm.y : arm.x-e.x);
        t.alus.push({ x:a, y:a+arm.y-arm.x, reverse:arm.reverse !== minus });
      }
      offset += e.y-e.x;
    }
    if (offset === seq.length) t.seq = seq.toUpperCase();
  });
  for (const row of rows) {
    const all = byLabel.get(row.label) || [];
    row.models = all.filter(t => t.seq);
    row.geneCount = new Set(all.map(t => t.gene)).size;
    row.incomplete = all.length !== row.models.length;
  }
  return { pseudo, aluCount, modelCount:byId.size, usableCount:[...byId.values()].filter(t => t.seq).length };
}
