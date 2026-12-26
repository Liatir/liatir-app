import { AREAS } from '../../other-lines/src/rules.js';
import { LIMITS as ANIMALS } from '../../single-animals/src/rules.js';

// Alignment of the long reads of the founding culture.
export const GENOME = { minMapQ: ANIMALS.minMapQ };

// Finding sites, telling the two chromosome copies apart in the long reads, confirming the sites in the short reads of the
// founding culture and reading markers in the lines: the limits of the test on single animals, on the published genome.
export const LIMITS = {
  ...ANIMALS,
  markerGap: 700,                  // one marker for each short fragment is enough
  maxControls: 600                 // controls read in every library, evenly spaced over the genome
};

// The decision, fixed after the depth and the markers of the lines are known and before any line is opened for segments.
export const DECISION = {
  // Where a line lost one copy, from single-letter markers alone. A second genome that kept both copies would leave a
  // little of the lost letter, so up to a tenth of it does not count as a copy still there.
  ...AREAS,
  window: 50000, minLost: 100000, copyLow: 0.35, copyHigh: 1.3,
  hetLow: 0.2, hetHigh: 0.8, homTail: 0.1, depthLow: 0.2, depthHigh: 2.5,
  evenStretches: false,

  // Both questions: only places that no earlier test read in that line
  // First question
  predictedLost: 5,                // fragments of the lost copy that two genomes predict, for a line to count
  lostLines: 3, oneGenome: 0.1, twoGenomes: 0.5,

  // Second question
  expectedMinor: 6,                // expected fragments with the segment, for a site to count
  near: 2.5, gone: 0.1, fixed: 0.4,   // the share against that of the founding culture
  lineSites: 20, siteShare: 0.75,
  shareLines: 15, lineShare: 0.75    // depth lets 19 lines count
};
