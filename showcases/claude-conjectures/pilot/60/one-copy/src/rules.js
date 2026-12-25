import { AREAS } from '../../other-lines/src/rules.js';

// Fixed on 25 December 2026 before any of these places was searched for segments. Changing a limit is a new analysis.
// Finding sites, recognizing forms and confirming them in the founding clone use the limits of the first two-form test.
export const LIMITS = {
  ...AREAS,
  // Where one copy is missing: smaller windows, because deletions are short, and half the usual depth
  window: 20000,
  minLost: 100000,
  copyLow: 0.4, copyHigh: 0.625,
  depthLow: 0.2,
  evenStretches: true,        // some lines carry duplications longer than most stretches

  // Seeing both forms. A single copy gives half the reads, so the samples of a line are added together.
  form: { minFragments: 2, minBoundary: 1, minShare: 0.02, minLinked: 1, linkedShare: 0.8 },
  expectedMinor: 3,           // expected fragments of the rarer form a candidate needs to count, whatever it shows
  controlTotal: 20,           // fragments a control needs to count, whatever it shows

  // Decision over lines
  lineCandidates: 1, lineControls: 2,
  minLines: 4, minCandidates: 10, lineShare: 0.75
};

// Second analysis, fixed on 25 December 2026 after the test above stopped at the founding clone, and before any
// descendant library was searched for segments. Every other limit stays as it is.
export const FOLLOW_UP = { minLines: 2, minCandidates: 6, lineShare: 1 };
