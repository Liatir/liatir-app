// Fixed on 24 December 2026 before any long read or initial-clone read was downloaded, and before
// any descendant read was examined for segments. Changing one is a new analysis.
export const RULES = {
  // The stretch lost in both D5C3 samples. Chosen after step 1, so the whole test is exploratory.
  contig: 'CP075497.1', start: 1000000, stop: 3000000,

  // Discovery in long reads
  minMapQ: 30,
  minNoted: 50,               // smallest insertion or deletion noted in a read
  minEvent: 100, maxEvent: 10000,
  flank: 500,                 // a read is informative when it is aligned this far past both sides
  positionSlack: 50, lengthSlack: 0.1,
  minReadMarkers: 5, haplotypeAgreement: 0.9,
  maxUnassigned: 0.2,         // more long reads than this fitting neither chromosome copy stops the test
  minHaplotypeReads: 20,
  minFormReads: 4, minFormShare: 0.03,   // both forms on the retained copy: a candidate
  fixedShare: 0.95,           // one form per copy, different between copies: an ordinary control
  maxOther: 0.2,              // share of reads with some other rearrangement at the site
  depthLow: 0.5, depthHigh: 1.5,
  tandemShare: 0.2,           // repeat-length changes are excluded

  // Exact words of 25 letters that only one form contains
  k: 25, junctionReach: 24,   // every word crosses the junction itself, never only its surroundings
  markerReach: 400, otherFormReach: 300,
  wordShare: 0.5, foreignShare: 0.02, wordReads: 60,
  minJunctionWords: 5, minMarkerWords: 5,

  // Sites closer than a long read are one locus, represented by its best covered site
  locusGap: 20000,
  minLoci: 5, minControls: 5,

  // Counting in paired short reads
  fragmentWords: 2,
  minFragments: 3, minBoundary: 2, minShare: 0.02,
  minLinked: 2, linkedShare: 0.8,
  expectedMinor: 6,           // expected fragments of the rarer form needed to call its absence

  // Decision
  controlMax: 0.2, supportShare: 0.5, againstShare: 0.1, alpha: 0.01
};
