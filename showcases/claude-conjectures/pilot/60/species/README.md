# 60 · are the rare segments older than the species that carry them?

26 December 2026 · [Study](../../../report/60.md) · [The test on single animals](../single-animals/README.md) · [The test on nuclei](../nuclei/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Rules fixed. No segment of one species has been compared with another species yet.

## Question

In these animals a few DNA molecules carry segments that the others lack, on the same chromosome copy. Two stories fit:

- **Removed.** The segments are old and belong to the genome. Most copies lose them again in every generation.
- **Inserted.** The segments are new. They jumped in recently, and only a few molecules have them so far.

**Two species can tell the stories apart.** A new insertion is not at the same place in another species. An old segment is, and since the split its letters have changed as much as those beside it. If it is **rare in both** species, something has kept it rare for all that time without losing it.

## Data

The genomes and lists of sites that the [test on single animals](../single-animals/README.md) made from single wild animals of the Sanger Institute (PRJEB63369, [file list](../../../datasets/60/single-animals.csv)). Only the first animal of each species serves, the one that found the sites. The genomes and the letters of the segments are not published here.

**The pair that decides** is *Adineta* NORD6, from Svalbard, and *Adineta* AUS7, from southern Norway. The letters beside their sites differ at about 2 of 100. For comparison, the two chromosome copies inside one of these animals differ at about 1.3 of 100. So the split is not very old, but the letters can show whether a segment has gone through it.

**Other pairs cannot decide.** *Macrotrachela* AUS9 and LONGA1 differ at about 9 of 100 beside the sites, and the two *Adineta* differ from *A. vaga* at about 14. Too few of their ordinary insertions can be found again. They are reported beside the result.

## Rules

They are in [rules.js](src/rules.js).

1. **Sites** of one species, as the earlier test accepted them. *Segments* are its candidates: rare on both chromosome copies. *Ordinary insertions* are its controls: one form on each copy.
2. **The same place** in the other genome is found by the 1,500 letters on each side, never by the segment. At least 500 letters on each side must align. Up to five places are looked at for each site.
3. **The same segment.** The other species has a site within 100 letters of that place, with a similar length (at least 80%) and similar letters (at least 80% equal, in the same direction).
4. **Rare again.** There, too, the segment is on at most 25% of the molecules of each chromosome copy.
5. **Changed letters.** For segments that are rare in both, the share of changed letters is compared with the share beside them. A mix-up of samples would give segments without changes.
6. **Both ways.** NORD6 is looked up in AUS7, and AUS7 in NORD6. Both must agree.
7. **Chance.** Every segment is also compared with the place of another site. Members of one family of mobile DNA would show up there.

**Decision**

| Result | Condition, in both directions |
| --- | --- |
| **As old as the split, and rare in both** | At least 25% of the segments that can be compared are there again and rare again, more often than ordinary insertions (p < 0.001). Their letters changed at least half as much as those beside them |
| **Younger than the split** | At most 2% are |
| **Unresolved** | Anything else. Also with fewer than 50 comparable segments or ordinary insertions, or if more than 5% of the ordinary insertions look the same |

**Enough places.** Before these rules were fixed, the Plugin counted how many sites have a place in the other genome, without looking at the segments. The deciding pair has far more than 50 of each kind in both directions.

**No second set of rules on these species.**

## A second question: do the segments end alike?

DNA that is cut out or jumps in by one machinery often carries a mark at its ends. The Plugin **learns the letters** that the ends of the segments prefer in the *A. vaga* culture of the same project. Then it asks whether the segments of a wild animal fit that pattern better than its ordinary insertions do.

- The pattern covers 10 letters outside and 20 inside each end. When a segment starts with the letters that follow it, its exact cut is not known, so every possible cut is tried, for segments and ordinary insertions alike.
- **The same pattern:** a segment beats an ordinary insertion in at least 70% of all comparisons (50% is chance), with p < 0.001.
- **No such pattern:** at most 55%. Anything else is unclear, and an animal needs at least 50 sites of each kind.
- It is asked of NORD6, AUS7, AUS9 and LONGA1.

**Before the rules were fixed**, the Plugin checked in *A. vaga* alone that a pattern learned from one half of its segments can be recognized in the other half. No wild animal was read for it.

## What a result can mean

- **Old and rare in both** would speak against new insertions. A segment that most molecules lack, for as long as two species exist, must be lost again and again and still be passed on. That is what removal from most cells looks like.
- It would **not** show the cutting, or in which cells it happens. A segment could also be put back at the same place from a copy kept elsewhere. The sites exclude segments whose words lie elsewhere in the assembled genome, but not a copy that the assembly missed.
- **Younger** would speak against the idea in these species: the segments would come and go.
- **The two species are close relatives.** The result would not say how much older than their split the segments are.

## Checks before the data

- **Rules, letters and ends.** [check.mjs](check.mjs) tests every verdict, the comparison in both directions of reading, and the search for a pattern.
- **Artificial species.** [fixture.mjs](fixture.mjs) builds three pairs whose genomes differ at 2.5 of 100 letters, with parts of one genome turned around. Released Liatir 1.2.0 called all three right:

| Artificial pair | Segments rare again, first in second and back | Ordinary insertions | Changed letters, segments and beside | Verdict |
| --- | ---: | ---: | ---: | --- |
| Old segments, 3 of 4 in each list | 58 of 74, 58 of 76 | 0 of 72, 0 of 71 | 2.4% and 2.5% | As old as the split, and rare in both |
| New segments | 0 of 95, 0 of 96 | 0 of 72, 0 of 69 | – | Younger than the split |
| Shared without any change, as after a mix-up | 58 of 73, 58 of 75 | 0 of 74, 0 of 71 | 0% and 2.4% | Unresolved: changed less than beside |

- **Artificial ends.** A pattern planted in one pair was found again in the second species, and none was found in the two animals without it.
- **Separate code.** [recheck.py](recheck.py) finds the places with another program (BWA) and compares segments by the short words they share. It counts the same segments in all three pairs.

## Files

The [Plugin](src/index.js) needs the released Liatir app and the records of the test on single animals. [run.sh](run.sh) runs its stages.
