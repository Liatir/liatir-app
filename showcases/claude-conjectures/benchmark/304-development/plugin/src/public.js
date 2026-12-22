// Published percentages transcribed from the human dossier and audit Module 1.
// Inputs are summaries. No assumption of equal site or copy weights.
const source = {copies:89, ag:11.4, tc:2.4};
const audit = {
  all:{copies:1564, ag:3.1043, tc:2.7607, difference:0.3436},
  single:{copies:569, ag:4.37, tc:4.13, difference:0.2396},
  both:{copies:995, ag:2.76, tc:2.39, difference:0.3668}
};
const round = value => Number(value.toFixed(9));
const interval = (x,r) => [x-r,x+r];
function bounds(values) {
  return [round(Math.min(...values)),round(Math.max(...values))];
}
function combine(a,b,fn) {
  return a.flatMap(x => b.map(y => fn(x,y)));
}
function within(a,b) { return a[1]>=b[0] && b[1]>=a[0]; }

export function published() {
  const {all,single,both} = audit;
  if (single.copies+both.copies!==all.copies ||
      Math.abs(all.ag-all.tc-all.difference)>1e-10) throw new Error();
  const copyShare = single.copies/all.copies;
  const weight = {};
  for (const field of ['ag','tc','difference']) {
    const tolerance = field==='difference' ? 0.00005 : 0.005;
    const one = interval(single[field],tolerance);
    const two = interval(both[field],tolerance);
    const total = interval(all[field],0.00005);
    const pooled = bounds(combine(one,two,(a,b) => copyShare*a+(1-copyShare)*b));
    const implied = bounds(total.flatMap(y => combine(one,two,(a,b) => (y-b)/(a-b))));
    weight[field] = {equalCopyRange:pooled, publishedRange:bounds(total),
      compatible:within(total,pooled), impliedSingleShare:implied};
  }
  // These are necessary marginal ranges, not a simultaneous fit.
  const sourceRange = bounds(combine(interval(source.ag,0.05),interval(source.tc,0.05),(a,t) => a-t));
  const allRange = interval(all.difference,0.00005);
  const ceilingA = Math.max(single.ag,both.ag)+0.005;
  const floorT = Math.min(single.tc,both.tc)-0.005;
  const ceiling = ceilingA-floorT;
  const complement = [0.01,source.copies/all.copies,0.1].map(f => ({
    share:round(f),
    difference:round((all.difference-f*(source.ag-source.tc))/(1-f)),
    range:bounds(combine(allRange,sourceRange,(a,b) => (a-f*b)/(1-f)))
  }));
  return {source,audit,singleCopyShare:round(copyShare),weight,sourceRange,
    maximumAg:round(ceilingA),minimumAgGap:round(source.ag-0.05-ceilingA),
    maximumMix:round(ceiling),minimumGap:round(sourceRange[0]-ceiling),
    maximumCommonMix:round(Math.max(single.difference,both.difference)+0.00005),
    complement,zeroThreshold:bounds(combine(allRange,sourceRange,(a,b) => a/b))};
}
