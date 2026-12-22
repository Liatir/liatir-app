// Known-answer checks of the chromosome 6 scoring on invented counts. No real data.
import assert from 'node:assert/strict';
import { analyze } from './plugin/src/markers.js';

const samples = ['D5C3-45', 'D5C3-81', 'H3C4-68', 'H3C4-133'];
const length = 10_000_000;

function build({ lostUntil = 3_150_000, reversed = false, halved = false } = {}) {
  const depthLines = [];
  for (let s = 0; s < length; s += 100_000) {
    const first = halved && s + 100_000 <= lostUntil ? 50 : 100;   // a deletion in D5C3-45 only
    depthLines.push(['CP075497.1', s, s + 100_000, first * 1e5, 100e5, 100e5, 100e5].join('\t'));
  }
  const snpLines = [];
  for (let pos = 5_001; pos < length; pos += 5_000) {      // 20 markers per window
    const fromEnd = reversed ? length - pos : pos;
    const lost = fromEnd < lostUntil;
    const test = lost ? '100,1' : '50,50';
    const first = lost && halved ? '50,1' : test;
    snpLines.push([pos, 'A', 'G', 99, first, test, '50,50', '48,52'].join('\t'));
  }
  return { length, depthLines, snpLines, samples };
}

const forward = analyze(build()).summary;
assert.equal(forward.verdict, 'recovered');
assert.equal(forward.interval.end, 'start');
assert.equal(forward.checks.boundaryFromEnd, 3_100_000);      // the 3.1–3.2 Mb window is half lost
assert.equal(forward.checks.residualMinorFraction['D5C3-45'], 0.0099);

const reversed = analyze(build({ reversed: true })).summary;
assert.equal(reversed.interval.end, 'end');
assert.match(reversed.checks.orientation, /reversed/);

const none = analyze(build({ lostUntil: 0 })).summary;
assert.equal(none.verdict, 'failed');
assert.equal(none.interval, null);

const deleted = analyze(build({ halved: true })).summary;       // loss by deletion, not by copying over
assert.equal(deleted.verdict, 'failed');
assert.deepEqual(deleted.reasons, ['D5C3-45 depth ratio 0.5 inside the interval']);

assert.throws(() => analyze({ ...build(), samples: [...samples].reverse() }), /Sample order/);
console.log('analysis checks passed');
