import { verify, table, families, add, check } from './read.js';
import { flanks } from './maps.js';
import { models, fasta } from './models.js';
import { rc, informative, aluPairs, broadPairs, coverage } from './pairing.js';

function evidence(t, copy, length) {
  const anchors = [];
  for (let i=1; i<t.exons.length; i++) {
    const a = t.exons[i-1], b = t.exons[i], j = b.offset;
    if (Math.max(a.x,b.x)-Math.min(a.y,b.y) < 50 || Math.min(a.y-a.x,b.y-b.x) < length) continue;
    const word = t.seq.slice(j-length,j+length);
    if (!informative(word)) continue;
    let x = copy.indexOf(word);
    while (x >= 0) {
      anchors.push({ gene:t.gene, word, offset:x+length-j, j, x });
      x = copy.indexOf(word,x+1);
    }
  }
  return anchors;
}

function junctions(row, library) {
  row.support = [];
  row.hasAlu = row.models.some(t => aluPairs(t).length > 0);
  if (!row.sequence) return;
  for (const [direction,copy] of [row.sequence,rc(row.sequence)].entries()) {
    for (const t of row.models) {
      if (!row.short && evidence(t,copy,12).length) row.short = true;
      const anchors = evidence(t,copy,16);
      if (!anchors.length) continue;
      for (const a of anchors) {
        for (const word of [a.word,rc(a.word)]) add(library,word,{ anchor:a, word });
      }
      const offsets = [...new Set(anchors.map(a => a.offset))];
      const alu = coverage(aluPairs(t),t.seq,copy,offsets);
      const broad = coverage(broadPairs(t.seq),t.seq,copy,offsets);
      const two = anchors.some(a => anchors.some(b =>
        b.j > a.j && b.x > a.x && Math.abs(a.offset-b.offset)<=25));
      row.support.push({ direction, anchors, alu, broad, two });
    }
  }
}

// Re-read all reference transcripts to catch other genes carrying a complete
// boundary word, even if the other gene has no annotated junction there.
async function alternatives(input, library, pseudo) {
  const prefix = new Map(), hits = new Set();
  const code = ch => (ch >> 1) & 3;
  for (const [word,targets] of library) {
    let k = 0;
    for (let i=0; i<10; i++) k = 4*k + code(word.charCodeAt(i));
    add(prefix,k,{ word,targets });
  }
  const lookup = new Uint8Array(1<<20);
  for (const k of prefix.keys()) lookup[k] = 1;
  let references = 0;
  await fasta(input.transcripts, (_,gene,sequence) => {
    references++;
    const seq = sequence.toUpperCase();
    let k = 0;
    for (let i=0; i<=seq.length-23; i++) {
      k = ((k<<2) | code(seq.charCodeAt(i))) & 1048575;
      if (i<9 || !lookup[k]) continue;
      for (const { word,targets } of prefix.get(k)) {
        if (!seq.startsWith(word,i-9)) continue;
        hits.add(word);
        for (const { anchor } of targets) {
          if (gene === anchor.gene) anchor.recovered = true;
          else if (pseudo.has(gene)) anchor.pseudo = true;
          else anchor.other = true;
        }
      }
    }
  });
  for (const [word,list] of library) for (const {anchor} of list) {
    check(anchor.recovered && (hits.has(word) || hits.has(rc(word))), 'Reference recovery failed');
  }
  return references;
}

function summarize(rows) {
  const count = test => rows.filter(test).length;
  const labels = test => new Set(rows.filter(test).map(r => r.label)).size;
  const j = r => r.support.length > 0;
  const mapped = r => r.gap !== undefined;
  const gap = r => mapped(r) && Math.abs(r.gap) <= 25;
  const clear = r => r.ins && gap(r) && !r.dup && !r.nearPseudo && !r.repeated;
  const unique = r => j(r) && !r.other && !r.strands && r.geneCount === 1 && !r.incomplete;
  const a = r => r.alu === 2;
  const b = r => r.broad === 2;
  const any = r => a(r) || b(r);
  const local = r => unique(r) && clear(r) && !r.pseudo && a(r);
  return {
    records:rows.length, positions:new Set(rows.map(r => r.site)).size, labels:labels(() => true),
    repeatedRecords:count(r => r.repeated), anchorValid:count(r => r.sequence),
    namedModel:count(r => r.geneCount > 0), multipleGenes:count(r => r.geneCount > 1),
    incompleteModels:count(r => r.incomplete), usableModel:count(r => r.models.length),
    groupAvailable:count(r => r.groups.length), sharedGroup:count(r => r.shared),
    reciprocal:count(mapped), nearZeroGap:count(gap), positiveGap:count(r => r.gap>25),
    negativeGap:count(r => r.gap < -25), duplicated:count(r => r.dup),
    nearbyProcessed:count(r => r.nearPseudo), insertionMapClear:count(clear),
    shortJunction:count(r => r.short), strictJunction:count(j), junctionLabels:labels(j),
    junctionAndClearMap:count(r => j(r) && clear(r)), twoJunctions:count(r => r.support.some(s => s.two)),
    strandConflict:count(r => r.strands), otherGeneWord:count(r => r.other),
    pseudogeneWord:count(r => r.pseudo), specificJunction:count(unique),
    parentAluPair:count(r => r.hasAlu), junctionAndParentAlu:count(r => j(r) && r.hasAlu),
    sameTranscriptAlu:count(r => r.alu >= 0), oneAluArm:count(r => r.alu === 1),
    twoAluArms:count(a), twoAluLabels:labels(a), allSupportedIsoformsAlu:count(r => a(r) && r.support.every(s => s.alu === 2)),
    sameTranscriptBroad:count(r => r.broad >= 0), oneBroadArm:count(r => r.broad === 1),
    twoBroadArms:count(b), twoBroadLabels:labels(b), eitherPair:count(any),
    eitherPairAndSpecific:count(r => any(r) && unique(r)),
    eitherPairAndClearMap:count(r => any(r) && clear(r)),
    localAluPass:count(local), localAluLabels:labels(local),
    localAluWithUnsharedGroup:count(r => local(r) && r.groups.length && !r.shared),
    localBroadPass:count(r => b(r) && unique(r) && clear(r) && !r.pseudo)
  };
}

export async function review(input) {
  const files = await verify(input);
  const { rows, total, consistent } = await table(input);
  await families(input,rows);
  const spans = await flanks(input,rows);
  const { pseudo, aluCount, modelCount, usableCount } = await models(input,rows,spans);
  const library = new Map();
  for (const row of rows) junctions(row,library);
  const references = await alternatives(input,library,pseudo);
  for (const r of rows) {
    r.shared = rows.some(q => q.label !== r.label && q.groups.some(k => r.groups.includes(k)));
    r.strands = new Set(r.support.map(s => s.direction)).size > 1;
    r.other = r.support.some(s => s.anchors.some(a => a.other));
    r.pseudo = r.support.some(s => s.anchors.some(a => a.pseudo));
    for (const k of ['alu','broad']) r[k] = Math.max(-1,...r.support.map(s => s[k]));
  }
  return {
    mode:input.mode, files, total, consistent, aluCount, modelCount, usableCount, references,
    multi:summarize(rows.filter(r => r.ins && r.hits>1)),
    single:summarize(rows.filter(r => r.ins && r.hits===1)),
    reference:summarize(rows.filter(r => !r.ins))
  };
}
