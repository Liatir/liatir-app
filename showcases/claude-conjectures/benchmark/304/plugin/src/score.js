import { createHash } from 'node:crypto';
import { panel, classes, conditions } from './generate.js';
import { detect } from './detect.js';
import { verifyTruth, requireCheck, contrastCheck } from './verify.js';

const count = (rows,fn) => rows.filter(fn).length;
const signal = r => r.kind==='full' || r.kind==='partial';
const spliced = r => signal(r) || r.kind==='isolated';
const assigned = r => r.result.status==='assigned';
const sameCounts = (a,b) => ['a','ag','t','tc'].every(k => a[k]===b[k]);

function accepted(r,branch) {
  const d = r.result;
  if (!assigned(r)) return false;
  const gate = branch==='gapped' ? d.tolerant : d.strict;
  const arms = branch==='exact' ? d.exactArms : d.mappedArms;
  return gate && (arms===-1 || arms>0);
}
function right(r,branch) {
  if (!spliced(r)) return r.kind===r.result.status;
  const d = r.result;
  return accepted(r,branch) && d.parent===r.which && d.strand===0 &&
    (branch==='exact' ? d.exactArms : d.mappedArms)===(r.expected || -1);
}
function measure(rows,branch) {
  const retained = rows.filter(r => accepted(r,branch));
  const truth = contrastCheck(rows.map(r => r.truth));
  const subset = contrastCheck(retained.map(r => r.truth));
  const measured = contrastCheck(retained.map(r => r.result));
  const sums = {a:0,ag:0,t:0,tc:0,unpairedA:0,unpairedT:0};
  for (const r of retained) {
    for (const k of ['a','ag','t','tc']) sums[k]+=r.result.arms[k];
    sums.unpairedA+=r.result.control.a;
    sums.unpairedT+=r.result.control.t;
  }
  return {presentations:rows.length,retained:retained.length,truth,subset,measured,
    selection:subset===null ? null : Number((subset-truth).toFixed(9)),
    scoring:measured===null ? null : Number((measured-subset).toFixed(9)),opportunities:sums};
}
function group(rows) {
  const n = fn => count(rows,fn);
  const metrics = {
    templates:rows.length, rawExact:n(r => r.result.raw),
    assigned:n(assigned), exactJunction:n(r => r.result.strict),
    gappedJunction:n(r => r.result.tolerant),
    multiGenomic:n(r => r.result.status==='genomic'),
    carriedBlock:n(r => r.result.status==='block'), ties:n(r => r.result.status==='tie'),
    divergent:n(r => r.result.status==='divergent'),
    incorrectAssignment:n(r => assigned(r) && (r.which!==r.result.parent || r.result.strand!==0))
  };
  for (const branch of ['exact','strictWithMappedArms','gapped']) {
    metrics[branch] = {
      accepted:n(r => accepted(r,branch)), correct:n(r => right(r,branch)),
      falseOrigin:n(r => !spliced(r) && accepted(r,branch)),
      missedSpliced:n(r => spliced(r) && !accepted(r,branch)),
      incorrectStructure:n(r => accepted(r,branch) && spliced(r) && !right(r,branch))
    };
  }
  return metrics;
}
function byCondition(rows,condition) {
  const sample = rows.filter(r => r.condition===condition);
  const paired = sample.filter(signal);
  const controls = rows.filter(r => signal(r) && r.condition==='unchanged');
  const metrics = {all:group(sample),paired:group(paired),byClass:{}};
  for (const kind of classes) metrics.byClass[kind] = group(sample.filter(r => r.kind===kind));
  for (const branch of ['exact','gapped']) {
    const baseline = r => controls.find(c => c.kind===r.kind && c.index===r.index);
    const m = {lost:count(paired,r => right(baseline(r),branch) && !right(r,branch)),
      gained:count(paired,r => !right(baseline(r),branch) && right(r,branch))};
    if (condition!=='gap') {
      m.stress = measure(paired,branch);
      if (condition!=='unchanged') m.mixture = measure([...controls,...paired],branch);
    }
    metrics[branch] = m;
  }
  return metrics;
}

export function evaluate(mode) {
  const full = mode==='full';
  const cases = panel(full);
  const answers = new Map(), rows = [];
  const hash = createHash('sha256');
  let orientations = 0, checks = 0;
  if (mode==='broken-key') cases[0].key.which=5;
  if (mode==='broken-input') cases[0].event.alt='PRIVATE304CANARY';
  requireCheck(cases.length===(full ? 768 : 96));
  for (const {event,key} of cases) {
    const id = [key.kind,key.index,key.condition].join('/');
    const truth = verifyTruth(event,key);
    // The detector only sees the representation, competing references and flanks.
    const d = detect(event);
    if (truth && d.status==='assigned') {
      requireCheck(sameCounts(truth.arms,d.arms) && sameCounts(truth.control,d.control));
      checks++;
    }
    if (d.status==='assigned') {
      requireCheck(d.strand===Number(key.flip) && d.parent===key.which);
      d.strand ^= Number(key.flip);
    }
    const normalized = JSON.stringify(d);
    hash.update(normalized);
    if (!answers.has(id)) answers.set(id,{flip:key.flip,normalized});
    else {
      const first = answers.get(id);
      requireCheck(first.flip!==key.flip && first.normalized===normalized);
      orientations++;
      answers.delete(id);
    }
    if (!key.flip) rows.push({kind:key.kind,index:key.index,which:key.which,
      condition:key.condition,expected:key.arms,truth,result:d});
  }
  requireCheck(!answers.size && orientations===cases.length/2 && rows.length===orientations);
  const unaltered = rows.filter(r => r.condition==='unchanged');
  for (const r of rows) {
    if (r.condition==='unchanged' || !spliced(r)) requireCheck(right(r,'exact') && right(r,'gapped'));
  }
  requireCheck(checks===(full ? 224 : 28));
  const summaries = {};
  for (const condition of conditions) {
    summaries[condition] = byCondition(rows,condition);
    for (const k of classes) requireCheck(summaries[condition].byClass[k].templates===(full ? 8 : 1));
  }
  return {mode,presentations:cases.length,templates:unaltered.length,orientationPairs:orientations,
    assignedCountChecks:checks,callDigest:hash.digest('hex'),overall:group(rows),conditions:summaries};
}
