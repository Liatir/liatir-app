import { AREAS } from '../../other-lines/src/rules.js';

// Fixed on 25 December 2026 before either Nanopore library was searched for segments. Changing a limit is a new analysis.
// Finding sites in the accurate long reads uses the limits of the first two-form test, unchanged.
export const LIMITS = {
  ...AREAS,
  // Where the lost copy is gone, from Nanopore letters at the markers. One letter in ten or so is misread.
  window: 20000, minLost: 60000,
  depthLow: 0.2, homTail: 0.15,
  copyLow: 0, copyHigh: 10,        // the missing stretch grew back in part, as a second copy of the kept one
  evenStretches: true,

  // Reading one form in one Nanopore molecule
  segmentWord: 12, segmentWordShare: 0.15,   // an insertion must resemble the known segment

  // First question: are both forms there, one count for each locus
  form: { minMolecules: 3, minShare: 0.02 },
  expectedMinor: 6,                // expected molecules of the rarer form a candidate needs to count, whatever it shows
  controlTotal: 20, maxOther: 0.3,
  minCandidates: 6, minControls: 6,
  supportShare: 0.75, againstShare: 0.1, controlMax: 0.2, alpha: 0.01,

  // Second question: do neighbouring segments go together on a molecule
  minGap: 1000,                    // closer sites could be one event
  expectedPair: 3,                 // expected molecules of the rarer form that also reach the neighbour
  linked: 0.5, independent: 0.25,  // share with the second segment, among molecules with the first minus those without it
  minPairs: 3, pairShare: 0.75
};
