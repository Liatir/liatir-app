---
title: Do rotifers remove segments of their own DNA?
description: An exploratory Liatir study of a microscopic animal. Two versions of the same DNA remain after one chromosome copy is lost, at 23 of 23 places against 1 of 59 controls.
---

# Do rotifers remove segments of their own DNA?

**A Liatir Scientific Showcase · 25 December 2026 · exploratory, not peer reviewed**

*Adineta vaga* is a rotifer, a microscopic freshwater animal that reproduces
without males. Some of its DNA molecules carry short segments that other
molecules lack. Inheritance alone could explain that, because the animal has two
copies of each chromosome and the copies can differ.

We looked where a line of animals had **lost one of the two copies**. An inherited
difference must end there, with one version left. At the new places we tested,
both versions remained at **23 of 23** candidates and at **1 of 59** ordinary
differences used as controls. Simple inheritance does not explain that. The result
does not show what does.

[Full results, rules and code](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/other-lines)

## Whose idea this is

- **Anthropic** proposed in [Claude Conjectures #60](https://conjectures.claude.com/genome-gazing/60)
  that these animals cut about 1,450 segments out of most copies of their genome.
  It described the two versions. Its own check of lines that had lost a chromosome
  copy was inconclusive.
- **Antoine Houtain** had already raised the possibility of programmed DNA
  elimination in the genus *Adineta*, in a [2024 doctoral thesis](https://difusion.ulb.ac.be/vufind/Record/ULB-DIPOT:oai:dipot.ulb.ac.be:2013/374034/Details).
- **This study** adds one measurement. It counts both versions, place by place, on
  the chromosome copy that remains, beside ordinary differences that must disappear.

## What we did

All data are public. [Houtain and colleagues](https://doi.org/10.1126/sciadv.aee0891)
kept lines of one *A. vaga* clone for up to 133 generations and sequenced them
([PRJNA929432](https://www.ebi.ac.uk/ena/browser/view/PRJNA929432)). Their study
lists where a line lost one chromosome copy and doubled the other.

1. **Find places in long DNA reads** from another culture of the same strain. A
   *candidate* shows both versions on the chromosome copy the line later kept. A
   *control* shows one version on each copy, as ordinary inheritance predicts.
2. **Confirm both versions** in the founding animals' DNA.
3. **Count each version** in the descendants, after the loss. Short DNA words that
   occur in only one version identify it.

## Result

![Dot plot of six chromosome stretches. Candidates have 2 to 45 percent of DNA fragments with the rarer version. Nearly all controls are at zero.](/showcases/rotifer-dna-segments/both-versions.svg)

| Line and place | Candidates with both versions | Controls with both versions |
| --- | ---: | ---: |
| D2B3, chromosome 1 | 12 of 12 | 1 of 25 |
| H4A4, chromosome 3 | 10 of 10 | 0 of 11 |
| Four lines with few places | 1 of 1 | 0 of 23 |
| **All new places** | **23 of 23** | **1 of 59** |
| D2B3, chromosome 6 (reported apart) | 11 of 11 | 1 of 26 |
| D5C3, chromosome 1 (reported apart) | 3 of 3 | 1 of 67 |
| D5C3, chromosome 6 (seen first) | 11 of 11 | 1 of 28 |

If candidates and controls behaved alike, a contrast this strong in the new places
would have a probability of 4 × 10⁻¹⁵. Neighboring places share one history, so
this number does not count independent events. Separate code gave the same call at
every place.

**Corrected on 25 December.** This page first said 25 of 25. Two of those places had
too few reads to count, and our rule had let them in because both versions were seen
there. The table now counts places by the number of reads alone. The conclusion is
the same.

## What did not work

- **The first test failed.** It looked for a loss of variation starting at the ends
  of chromosome 6, and found none.
- **The test planned for other lines ended unresolved.** It needed four lines with
  enough places to judge. Only two had them, because most losses are shorter than
  the published table suggests.
- **The result above comes from a second analysis.** It accepts two lines and
  requires both to agree. We wrote its rules after learning how many places each
  line offered, and before searching any descendant for segments. That is why we
  call it exploratory.

## Limits

- **It does not show cutting**, when it would happen, or in which cells. Repeated
  insertion at the same places would also leave two versions. Anthropic reports
  that water fleas, used as a comparison, also kept two forms.
- **One clone, one laboratory.** The candidates come from one long-read culture.
  D2B3 and H4A4 were each read in one sample after the loss.
- **Extra copies are possible in places.** At two of the 23 candidates, a third or
  more of the molecules carry the segment. Another copy elsewhere in the genome could
  explain those.
- **Three of 147 distinct controls kept both versions.** One suggests another copy
  in the genome. Two are unexplained.

Whether egg cells keep the segments and body cells lose them is still open.
Anthropic compared one [library of egg DNA](https://www.ebi.ac.uk/ena/browser/view/PRJNA558051)
with whole animals and found more segments in the eggs, but a single library cannot
rule out a difference between samples.

## What would test it next

The first is under way, with [rules published](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/one-copy)
before its data was opened. The second has not started.

- **The same clone, other lines.** In nine lines from the same laboratory, a stretch
  of at least 0.3 million letters is missing from one chromosome copy. Six of those
  lines were not used here. With a single copy left, two inherited versions are
  impossible.
- **Other animals.** Thirteen samples from five wild rotifer populations now have
  [public long reads](https://www.ebi.ac.uk/ena/browser/view/PRJEB63369) from
  another laboratory.

## What Liatir handled

Every step that decides the result ran in released Liatir 1.2.0, as a Plugin written
for this study, on a rented server. The checks with separate code and the figure used
its saved outputs. The [technical package](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/other-lines)
has the rules, code, file checksums, counts at every place and run logs.
[Earlier tests](https://github.com/Liatir/liatir-app/blob/main/showcases/claude-conjectures/report/60.md),
including the failed one, are kept beside it.
