---
title: Do rotifers remove segments of their own DNA?
description: An exploratory Liatir study of a microscopic animal. Two versions of the same DNA remain after one chromosome copy is lost, even in a line grown from a single egg.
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
differences used as controls.

Those lines had doubled the copy they kept. We then looked where **a single copy is
left**, so that a cell can inherit only one version. Both versions remained at
**12 of 12** candidates and at **1 of 23** controls.

Last, we read one of those lines in **long molecules**. It grew from a single egg.
Both versions sit whole on the one copy left, at **8 of 8** candidates and **0 of 11**
controls, and at most places in about the same proportion as in the original strain.
Simple inheritance does not explain these results. None of them shows what does.

Full results, rules and code: [first analysis](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/other-lines),
[single copy](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/one-copy)
and [long molecules](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/long-molecules).

## Whose idea this is

- **Anthropic** proposed in [Claude Conjectures #60](https://conjectures.claude.com/genome-gazing/60)
  that these animals cut about 1,450 segments out of most copies of their genome.
  It described the two versions, found both in lines grown from a single egg, and
  showed that neighboring segments tend to stay together. Its own check of lines that
  had lost a chromosome copy was inconclusive.
- **Antoine Houtain** had already proposed programmed DNA elimination in relatives
  of this animal, in a [2024 doctoral thesis](https://difusion.ulb.ac.be/vufind/Record/ULB-DIPOT:oai:dipot.ulb.ac.be:2013/374034/Details).
  It concerns large regions near chromosome ends, mainly in *Adineta ricciae*. The
  thesis asks why *A. vaga* does not show the same signs, and does not describe short
  segments inside chromosomes.
- **This study** adds one measurement. It counts both versions, place by place, on
  the chromosome copy that remains, beside ordinary differences that must disappear.

## What we did

All data are public. [Houtain and colleagues](https://doi.org/10.1126/sciadv.aee0891)
kept lines of one *A. vaga* clone for up to 133 generations and sequenced them
([PRJNA929432](https://www.ebi.ac.uk/ena/browser/view/PRJNA929432)). Their study
lists where a line lost one chromosome copy, and whether it doubled the other.

1. **Find places in long DNA reads** from another culture of the same strain. A
   *candidate* shows both versions on the chromosome copy the line later kept. A
   *control* shows one version on each copy, as ordinary inheritance predicts.
2. **Confirm both versions** in the founding animals' DNA.
3. **Count each version** in the descendants, after the loss. Short DNA words that
   occur in only one version identify it.

## Result where the remaining copy was doubled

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

## Result where a single copy is left

| Line and place | Candidates with both versions | Controls with both versions |
| --- | ---: | ---: |
| P500_C18_E3, chromosomes 1, 4 and 6 | 4 of 4 | 0 of 11 |
| H2C3, chromosome 6 | 7 of 7 | 0 of 7 |
| D2C1, chromosome 4 | 1 of 1 | 0 of 3 |
| Two lines with too few places | – | 1 of 2 |
| **All deciding places** | **12 of 12** | **1 of 23** |
| Three places reported apart | 13 of 14 | 1 of 75 |

The probability of this contrast, if candidates and controls behaved alike, is
8 × 10⁻⁷. None of these deciding places had been counted before.

- **The lost copy is gone.** At the deciding places, 3,898 DNA fragments carry marks of
  the copy that was kept and none carry marks of the lost one.
- **The rarer version is a small minority.** Its median is 11% of the fragments. A
  second copy present in every cell would give about half.
- **It is usually the version with the segment**, at 10 of 12 places. Copying errors in
  the laboratory can drop a segment, but they cannot add one back.

So the molecules in one sample differ from each other at these places. Whether the
difference lies between the cells of an animal or between animals is not known.

## Result on whole molecules

P500_C18_E3 was sequenced again after six more months, in reads long enough to hold a
segment and thousands of letters around it. We fixed the rules before searching them.

![Dot plot of twelve places. At ten, the share of molecules with the segment is nearly the same in the founding strain and in the line grown from one egg, mostly 3 to 7 percent.](/showcases/rotifer-dna-segments/same-share.svg)

- **Both versions are there whole**, at 8 of 8 candidates and 0 of 11 controls, on the
  only chromosome copy left. The short reads had already shown both versions at these
  eight places.
- **Neighboring segments mostly stay or go together**, in 4 of 5 pairs. At one of them a
  segment often stays without its neighbor.
- **The proportions are nearly the same as before.** At 10 of 12 places the share of
  molecules with the segment matches another culture of the founding strain. One egg
  with one chromosome copy would pass on one version, leaving 0% or 100%. We noticed
  this while checking the result. It was not one of our questions.
- **No molecule comes from the lost copy**, with or without the segments: 31,942
  molecules match the copy that was kept and none match the other. An egg could in
  principle carry two separate genomes, one with the segments and one without. Both
  would then have had to lose the same stretch of the same copy, at three places.

In these stretches, one inherited genome appears to give rise to both versions. That
fits Anthropic's idea. It is still not proof that the segments are cut out.

## What did not work

- **The first test failed.** It looked for a loss of variation starting at the ends
  of chromosome 6, and found none.
- **The test planned for other lines ended unresolved.** It needed four lines with
  enough places to judge. Only two had them, because most losses are shorter than
  the published table suggests.
- **The single-copy test ended unresolved too.** It again needed four lines and found
  three. Many of the published losses are too short, or did not show a single copy
  within our limits.
- **The long molecules added no new place.** We named five that had never been tested.
  Four had lost too little DNA for our limits and one held no candidate.
- **One place counted by our rules was false.** The rules gave 9 of 9 on long molecules.
  At one place the reads belonged to another piece of DNA, so we report 8 of 8.
- **The first two results come from second analyses.** They accept two lines and require
  every line to agree. We wrote their rules after learning how many places each line
  offered, which is why we call the study exploratory. We committed them before
  searching any descendant for segments.

## Limits

- **It does not show cutting**, when it would happen, or in which cells. Repeated
  insertion at the same places would also leave two versions. Anthropic reports
  that water fleas, used as a comparison, also kept two forms.
- **One clone, one laboratory.** The candidates come from one long-read culture.
  Every deciding line was read in one sample after the loss, except P500_C18_E3, which
  was read twice.
- **Extra copies are possible in places.** At two of the 23 candidates, a third or
  more of the molecules carry the segment. At one of the 12, the rarer version has 40%.
  Another copy elsewhere in the genome could explain those.
- **A few controls kept both versions.** In the first analysis it was three of 147
  distinct ones. One suggests another copy in the genome and two are unexplained. The
  one in the single-copy analysis is unexplained too.

Whether egg cells keep the segments and body cells lose them is still open.
Anthropic compared one [library of egg DNA](https://www.ebi.ac.uk/ena/browser/view/PRJNA558051)
with whole animals and found more segments in the eggs, but a single library cannot
rule out a difference between samples.

## What would test it next

Neither of these has started.

- **Other animals.** Thirteen samples from five wild rotifer populations have
  [public long reads](https://www.ebi.ac.uk/ena/browser/view/PRJEB63369) from another
  laboratory. The same places with both versions there would show that the pattern is
  not special to one clone.
- **Eggs against bodies.** Several egg and body samples from the same animals, read the
  same way, would show whether egg cells keep the segments. No public data of that kind
  is known to us.

## What Liatir handled

Every step that decides the result ran in released Liatir 1.2.0, as a Plugin written
for this study, on rented servers. The checks with separate code and the figure used
its saved outputs. The [technical package](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60)
has the rules, code, file checksums, counts at every place and run logs.
[Earlier tests](https://github.com/Liatir/liatir-app/blob/main/showcases/claude-conjectures/report/60.md),
including the failed one, are kept beside it.
