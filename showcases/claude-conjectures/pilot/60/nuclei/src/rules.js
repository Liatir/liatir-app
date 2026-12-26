import { LIMITS as ANIMALS } from '../../single-animals/src/rules.js';
import { RULES } from '../../two-forms/src/rules.js';

// Alignment of the long reads of the founding culture, as in the test on single eggs.
export const GENOME = { minMapQ: ANIMALS.minMapQ };

// The list of segments. Earlier tests had to read both junctions and both chromosome copies of a place in short reads.
// Here only the letters of the segment count, so more places can serve.
export const LISTS = {
  ...GENOME, k: RULES.k,
  minEvent: RULES.minEvent, maxEvent: RULES.maxEvent, flank: RULES.flank, ends: ANIMALS.ends,
  positionSlack: RULES.positionSlack, lengthSlack: RULES.lengthSlack, minFormReads: RULES.minFormReads,
  chunk: ANIMALS.chunk, minMolecules: 40,
  depthLow: RULES.depthLow, depthHigh: RULES.depthHigh, tandemShare: RULES.tandemShare, maxOther: RULES.maxOther,
  reachFar: ANIMALS.reachFar, reachShare: ANIMALS.reachShare,
  rareLow: 0.02, rareHigh: 0.2,              // of all molecules at the place. One hidden extra copy in every nucleus gives a third
  ordinaryLow: 0.35, ordinaryHigh: 0.65,     // on one of the two chromosome copies in every nucleus gives a half
  // Words of 25 letters that name one place
  textMolecules: 12, wordMolecules: 2, maxAway: 1, minWords: 25,
  similarWord: 17                            // two segments that share a word this long are never compared with each other
};

// Contacts
export const CONTACT = {
  near: 1000,                                // words this close belong to one piece of DNA
  pieceWords: 3, segmentWords: 2,            // words needed to place a piece, and to call it a segment
  bin: 100000,                               // contacts are expected bin by bin
  far: 1000000                               // on one chromosome, closer contacts say nothing about nuclei
};

// The decision, on contacts between different chromosomes only.
export const DECISION = {
  // A site that touches one region of another chromosome this improbably often also lies there. Such contacts are ignored,
  // and a site is left out when they are more than this share of its contacts with other chromosomes
  secondHome: 1e-6, maxSecond: 0.2,
  copies: 1.1,                               // a nucleus that holds a segment has it on both chromosome copies at 9 places of 10
  minTogether: 10,                           // meetings predicted if one group of nuclei held all segments, for the test to count
  minOrdinary: 10,                           // meetings of ordinary insertions expected, for them to check the method
  controlLow: 0.67, controlHigh: 1.5,        // found over expected. They fail when their 95% limits lie outside
  alpha: 0.001,
  // Where the count lies between chance (0) and one group of nuclei for all segments (1), with its 95% limits
  together: 0.5, togetherLow: 0.25, apartHigh: 0.25
};
