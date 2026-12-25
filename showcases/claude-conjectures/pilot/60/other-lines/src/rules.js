// Fixed on 24 December 2026 before any of these lines was downloaded. Changing a limit is a new analysis.
// Finding sites, recognizing forms and calling persistence use the limits of the first two-form test, unchanged.
export { RULES } from '../../two-forms/src/rules.js';

export const AREAS = {
  // Markers: single-letter differences between the two copies, read from the long reads
  margin: 20000,
  snpLow: 0.3, snpHigh: 0.7, snpOther: 0.05,
  spacing: 250,
  alleleReads: 60, alleleWordShare: 0.8,

  // Where a line really lost one copy, from markers alone (the limits of step 1, in 50,000-letter windows)
  window: 50000,
  depthLow: 0.5, depthHigh: 2,
  hetLow: 0.2, hetHigh: 0.8, homTail: 0.02,
  minMarkers: 10, lostRetention: 0.1,
  minLost: 200000,
  copyLow: 0.8, copyHigh: 1.25,
  edge: 5000,                 // a site this close to a window that was not lost is left out

  // Decision over lines
  lineCandidates: 3, lineControls: 3,
  minLines: 4, lineShare: 0.75
};

// Second analysis, fixed on 25 December 2026 after the test above stopped at the founding clone with two measurable
// lines, and before any descendant library was searched for segments. Every other limit stays as it is.
export const FOLLOW_UP = { minLines: 2, lineShare: 1 };
