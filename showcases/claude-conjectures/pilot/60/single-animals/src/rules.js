import { RULES } from '../../two-forms/src/rules.js';
import { LIMITS as LONG } from '../../long-molecules/src/rules.js';

// The genome of the animal that finds the sites, and every alignment to it.
export const GENOME = {
  assembleLetters: 8e9,            // the first letters of its reads are assembled, and all of its reads are mapped
  minContig: 100000,               // shorter pieces are never searched
  minMapQ: RULES.minMapQ
};

export const LIMITS = {
  ...GENOME,

  // Finding a segment in a long read uses the limits of the first two-form test, unchanged
  flank: RULES.flank, minEvent: RULES.minEvent, maxEvent: RULES.maxEvent,
  segmentWord: LONG.segmentWord, segmentWordShare: LONG.segmentWordShare,

  // Evenly spaced places that measure depth, copies and relatedness, never segments
  places: 1000, minStep: 50000,
  chunk: 2000000,

  // Copies of one molecule made before sequencing: both ends this close
  ends: 10,

  // The two chromosome copies, from the letters of the molecules that cross one place
  markerLow: 0.2, markerOther: 0.05, markerDepth: 10, markerSpacing: 25,
  seeds: 5, markerAgreement: 0.8,
  sideMarkers: 2, sideAgreement: 0.9,      // on each side of the site, so a molecule that switches copy cannot vote
  minMarkers: 10,                          // fewer in a place: its two copies cannot be told apart
  thirdMolecules: 3, thirdShare: 0.05,

  // Contigs of the animal itself: main depth and two copies
  depthLow: RULES.depthLow, depthHigh: RULES.depthHigh, twoCopies: 0.5,

  // Sites
  minCopy: 20, minFormReads: RULES.minFormReads, minFormShare: RULES.minFormShare, fixedShare: RULES.fixedShare,
  maxOther: RULES.maxOther, tandemShare: RULES.tandemShare,
  maxRare: 0.25,                   // a hidden extra copy in every cell gives a third or more
  maxElsewhere: 0.1,               // share of the segment's words found elsewhere in the genome
  reachFar: 2000, reachShare: 0.5, // molecules of both forms must go on, beside the segment, equally far
  locusGap: RULES.locusGap,

  // Which sites count in a deciding animal, from depth alone
  minEach: 8,                      // on each copy
  expectedMinor: 6, controlTotal: 20,
  form: { minMolecules: 3, minShare: 0.02 },

  // Decision
  animalCandidates: 5, animalControls: 5,
  minAnimals: 5, minSpecies: 2, animalShare: 0.75,
  supportShare: 0.75, againstShare: 0.1, controlMax: 0.2, alpha: 0.01
};
