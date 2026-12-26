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
  thirdHolders: 0.5,                       // two differences belong together when at least this share of their molecules carry both

  // Contigs of the animal itself: main depth and two copies
  depthLow: RULES.depthLow, depthHigh: RULES.depthHigh, twoCopies: 0.5,

  // Sites
  minCopy: 20, minFormReads: RULES.minFormReads, minFormShare: RULES.minFormShare, fixedShare: RULES.fixedShare,
  maxOther: RULES.maxOther, tandemShare: RULES.tandemShare,
  maxRare: 0.25,                   // a hidden extra copy in every cell gives a third or more
  maxElsewhere: 0.1,               // share of the segment's words found elsewhere in the genome
  reachFar: 2000, reachShare: 0.5, // molecules of both forms must go on, beside the segment, equally far
  maxLinked: 1,                    // differences that the molecules with the segment share and the others of their copy lack
  maxSkipped: 2 / 3,               // of the molecules copied with their segment, those where a copy lost it
  locusGap: RULES.locusGap
};

// The decision, which no stage before it uses.
export const DECISION = {
  // A sample with a third version at more places than this holds more than one animal
  thirdPlaces: 0.5,

  // Which sites and animals count, from depth alone
  minEach: 8,                      // molecules on each copy of a site
  minLoci: 10,                     // candidates, and controls
  minExpected: 30,                 // molecules with a segment, from the shares in the first animal

  // One animal, from all of its sites together. Another clone may lack a segment at some places, so half of them are enough.
  bothAmount: 0.25, oneAmount: 0.1, // molecules with a segment, found over expected
  minSpread: 0.5,                  // sites that show one, found over expected from that amount
  controlMax: 0.2,
  alikeDensity: 0.2,               // candidates per letter in the first comparison animal, against the poorest deciding group

  // All animals
  minAnimals: 5, minSpecies: 2, animalShare: 0.75, alpha: 0.01
};
