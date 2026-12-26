import { LIMITS as ANIMALS } from '../../single-animals/src/rules.js';

// The same place in two species, from the letters beside it and never from the segment.
export const PLACES = {
  beside: 1500, minBeside: 500,        // letters taken on each side, and letters that must align on each side
  hits: 5,                             // places of the other genome looked at for one place
  slack: 100                           // a site of the other species this close to the place is at the same place
};

// The comparison of the segments
export const DECISION = {
  minLength: 0.8, minSame: 0.8,        // two segments are the same with similar lengths and letters
  maxRare: ANIMALS.maxRare,            // the segment is the rarer form on both chromosome copies
  minPlaces: 50,                       // places that can be compared, in each direction
  old: 0.25, young: 0.02,              // share of them where the other species has the same segment, rare again
  controlMax: 0.05, alpha: 0.001,
  minChange: 0.5                       // letters changed in the segments, against the letters beside them
};

// The pattern at the ends of the segments, learned in A. vaga and tested in the wild animals
export const ENDS = {
  outside: 10, inside: 20, rounds: 10, pseudo: 1,
  minSites: 50, clear: 0.7, none: 0.55, alpha: 0.001   // chance that a segment scores higher than an ordinary insertion
};
