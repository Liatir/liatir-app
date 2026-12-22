import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { cases, present, loads, offsets } from './families.js';
import { published } from './public.js';
import { verify } from './verify.js';
import { detect } from './detect.js';

const count = (rows,fn) => rows.filter(fn).length;
const round = v => Number(v.toFixed(9));
const branches = ['exact','tolerant'];
function accepted(r,b) {
  const d=r.call;
  if (d.status!=='assigned') return false;
  return b==='exact' ? d.strict && d.exactArms!==0 : d.tolerant && d.mappedArms!==0;
}
function correct(r,b) {
  return accepted(r,b) && r.call.parent===r.key.parentIndex && r.call.strand===0 &&
    (b==='exact' ? r.call.exactArms : r.call.mappedArms)===r.key.arms;
}
function contrast(values) {
  if (!values.length) return null;
  let sum=0;
  const total={a:0,ag:0,t:0,tc:0};
  for (const v of values) {
    assert(v.a>0 && v.t>0 && v.ag<=v.a && v.tc<=v.t);
    sum+=v.ag/v.a-v.tc/v.t;
    for (const k of Object.keys(total)) total[k]+=v[k];
  }
  return {...total,copy:round(100*sum/values.length),pooled:round(100*(total.ag/total.a-total.tc/total.t))};
}
function summary(rows,n) {
  assert.equal(rows.length,n);
  const result={n,truth:contrast(rows.map(r => r.truth))};
  for (const b of branches) {
    const kept=rows.filter(r => accepted(r,b));
    const retained=contrast(kept.map(r => r.truth));
    const measured=contrast(kept.map(r => r.call.arms));
    const effects={};
    for (const k of ['copy','pooled']) {
      effects[k]=!retained ? null : {
        selection:round(retained[k]-result.truth[k]),scoring:round(measured[k]-retained[k])};
    }
    result[b]={kept:kept.length,correct:count(kept,r => correct(r,b)),
      partialKept:count(kept,r => r.key.arms===1),partialCorrect:count(kept,r => r.key.arms===1 && correct(r,b)),
      retained,measured,effects};
  }
  return result;
}

function challenges(rows,n) {
  const expected={genomic:'genomic',fragment:'genomic',block:'block',eroded:'block',
    tie:'tie',near:'assigned',displaced:'assigned',isolated:'assigned'};
  const report={};
  for (const [kind,status] of Object.entries(expected)) {
    const group=rows.filter(r => r.key.kind===kind);
    assert.equal(group.length,n);
    const statuses={};
    for (const {call} of group) statuses[call.status]=(statuses[call.status]||0)+1;
    const value={expected:status,statuses};
    for (const b of branches) {
      const wrongParent=r => r.call.parent!==r.key.parentIndex || r.call.strand!==0;
      const correctCall=r => status!=='assigned' ? r.call.status===status :
        accepted(r,b) && !wrongParent(r) &&
        (b==='exact' ? r.call.exactArms : r.call.mappedArms)===(kind==='isolated' ? -1 : 2);
      value[b]={accepted:count(group,r => accepted(r,b)),correct:count(group,correctCall),
        wrongParent:count(group,r => accepted(r,b) && wrongParent(r))};
      if (!['eroded','displaced'].includes(kind)) assert.equal(value[b].correct,n);
    }
    report[kind]=value;
  }
  return report;
}

export function evaluate(mode) {
  const full=mode==='full', n=full ? 12 : 2;
  const panel=cases(full);
  assert.equal(panel.length,132*n);
  const hash=createHash('sha256');
  const studies=[], controls=[];
  let checks=0;
  if (mode==='broken-key') panel[0].key.parentIndex=7;
  for (const row of panel) {
    const key=row.key;
    let normalized, truth;
    for (const flip of [false,true]) {
      const event=present(row,flip);
      if (mode==='broken-input') event.alt='PRIVATE304CANARY';
      const counts=verify(event,key,flip);
      const call=detect(event);
      if (call.status==='assigned') call.strand^=Number(flip);
      if (counts) {
        assert.equal(call.status,'assigned');
        assert.equal(call.strand,0);
        assert.equal(call.parent,key.parentIndex);
        assert.deepEqual(call.arms,counts);
        assert.equal(call.control.ag+call.control.tc,0);
        checks++;
      }
      hash.update(JSON.stringify(call));
      if (flip) {
        assert.deepEqual(counts,truth);
        assert.deepEqual(call,normalized);
      } else {
        normalized=call;
        truth=counts;
      }
    }
    (key.study ? studies : controls).push({key,truth,call:normalized});
  }
  assert.equal(checks,248*n);
  const baseline=studies.filter(r => !r.key.load);
  const unchanged=summary(baseline,4*n);
  for (const b of branches) assert.equal(unchanged[b].correct,4*n);

  const get=(direction,load,offset,kind) => studies.filter(({key:k}) =>
    k.direction===direction && k.load===load && k.offset===offset &&
    (k.kind===kind || k.kind==='partial'));
  const matrix=[];
  for (const direction of ['ag','tc']) for (const load of loads) for (const offset of offsets)
    for (const kind of ['fixed','equal','second'])
      matrix.push({direction,load,offset,kind,...summary(get(direction,load,offset,kind),2*n)});
  const nulls={};
  for (const [name,a,t] of [['balanced',2,2],['agNear',2,60],['tcNear',60,2]]) {
    const mixed=[...get('ag',2,a,'fixed'),...get('tc',2,t,'fixed')];
    nulls[name]=summary(mixed,4*n);
    assert.equal(Math.abs(nulls[name].truth.copy)+Math.abs(nulls[name].truth.pooled),0);
  }
  return {mode,families:n,presentations:2*panel.length,orientationPairs:panel.length,
    countChecks:checks,callDigest:hash.digest('hex'),publicConstraints:published(),
    unchanged,matrix,nulls,controls:challenges(controls,n)};
}
