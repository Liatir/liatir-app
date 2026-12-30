---
title: Do rotifers remove segments of their own DNA?
description: An exploratory Liatir study of a microscopic animal. Two versions of the same DNA remain after one chromosome copy is lost, and single wild animals hold both.
---

# Do rotifers remove segments of their own DNA?

**A Liatir Scientific Showcase · 30 December 2026 · exploratory, not peer reviewed**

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

We also read one of those lines in **long molecules**. It grew from a single egg.
Both versions sit whole on the one copy left, at **8 of 8** candidates and **0 of 11**
controls, and at most places in about the same proportion as in the original strain.

Next, we checked those proportions in 22 other lines, where every generation came from
a **single egg**. In all **20 lines** with enough data they are kept, across 543 places.

Then we read **single wild animals** of other species, sequenced by another laboratory.
In **six of six** with enough data, one animal holds both versions on the same
chromosome copy. So the difference exists inside an animal, not only between animals.

We also asked whether **the same few cell nuclei** hold all the segments. In a library
that records which pieces of DNA touched, two segments met 15 times where chance gives
0.7. The library is small, and by the rules we had published this is **unresolved**.

We then looked for the same segments in **two related species**. Each has about **a third**
of the other's segments at the same places, and they are **rare in both**. Ordinary
differences used as controls do that at 2 of 1,822 places. So many of these segments are not
new arrivals.

Last, we looked for a signal that could mark the segments. In a single-celled organism that
does cut its DNA, **small RNAs** help to find the pieces to remove. We found **no clear sign**
of that here, and this is **unresolved** too.

Simple inheritance does not explain these results, and recent insertion does not explain the
shared segments. None of the tests shows what does.

Full results, rules and code: [first analysis](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/other-lines),
[single copy](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/one-copy),
[long molecules](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/long-molecules),
[single eggs](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/single-eggs),
[single animals](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/single-animals),
[nuclei](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/nuclei),
[two species](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/species)
and [small RNAs](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60/small-rna).

## Whose idea this is

- **Anthropic** proposed in [Claude Conjectures #60](https://conjectures.claude.com/genome-gazing/60)
  that these animals cut about 1,450 segments out of most copies of their genome.
  It described the two versions, found both in lines grown from a single egg, and
  showed that neighboring segments tend to stay together. In wild samples it also found
  that segments share nuclei, 79 pairs against 11 by chance, and it reported a pattern
  shared by the segment ends in four genera of these animals. Its own check of lines that
  had lost a chromosome copy was inconclusive.
- **Antoine Houtain** had already proposed programmed DNA elimination in relatives
  of this animal, in a [2024 doctoral thesis](https://difusion.ulb.ac.be/vufind/Record/ULB-DIPOT:oai:dipot.ulb.ac.be:2013/374034/Details).
  It concerns large regions near chromosome ends, mainly in *Adineta ricciae*. The
  thesis asks why *A. vaga* does not show the same signs, and does not describe short
  segments inside chromosomes.
- **This study** adds four measurements. It counts both versions, place by place, on
  the chromosome copy that remains, beside ordinary differences that must disappear.
  It compares their proportions with those of the founding animals. It looks for both
  versions inside single animals, in data that Anthropic did not use. And it asks whether
  two species have the same rare segments at the same places.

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

## Result after single eggs, in 22 other lines

The proportions of the last test were noticed by chance, in one line. So we asked again
as a plan, in the other 22 lines, with rules published before reading them. Each
generation of these lines came from one egg. If a segment were an ordinary inherited
difference, the egg would leave it in none, half or all of the molecules.

- **The proportions are kept**, in 20 of 20 lines with enough data. Of 8,617 comparisons
  with the founding animals, 96% are within 2.5 times of the old share. The segment
  disappeared at none of them.
- **All segments of a sample rise or fall together.** In one sample every one of 462
  places rose, by about 2.7 times. In another sample of the same line, taken later, the
  amounts were back to the old level.
- **Ordinary differences stay still.** Their typical proportion is the same as in the
  founding animals in all 34 samples, within 1%. A general effect of the way the DNA was
  prepared would have moved them too. We added this comparison after seeing the result.

![Dot plot of 34 samples. In each, the typical segment lies between 0.8 and 2.7 times its share in the founding animals. Ordinary differences lie at one in every sample.](/showcases/rotifer-dna-segments/amounts.svg)

Something seems to set the amount of all segments at once, as a changing number of one
kind of cell would. Eggs or embryos are one possibility. This test cannot tell.

We also asked whether molecules with the segments ever come from a chromosome copy
that a line has lost. **That stays unresolved.** We had announced it before reading the
lines, because only one place was new. No such molecule was found there, where two
separate genomes in each egg predict about 31.

## Result in single wild animals

Every sample above was a culture of many animals. Two groups of animals, with and
without the segments, would have looked the same. So we turned to wild rotifers that the
**Wellcome Sanger Institute** sequenced **one at a time**
([PRJEB63369](https://www.ebi.ac.uk/ena/browser/view/PRJEB63369)). They come from water
holes on glaciers in Svalbard and Norway. One animal of each group served to find the
places. The others were read only there, under rules published first.

![Dot plot of six animals. In each, 72 to 87 percent of the places with a segment show both versions on one chromosome copy, and under 1 percent of the ordinary differences do. The tardigrade has no such place.](/showcases/rotifer-dna-segments/single-animals.svg)

- **One animal holds both versions on the same chromosome copy**, in 6 of 6 animals with
  enough data. Molecules with the segment turn up at 1,164 of 1,435 places, and at 9 of
  2,794 ordinary differences.
- **The places repeat in animals that are not of the same clone.** A chance mutation or a
  mistake in the laboratory would hardly repeat like that.
- **Tardigrades do not show it.** These other tiny animals went through the same
  laboratory work, and our search found no such place in them. So that work does not
  create the pattern by itself.

An adult can carry an egg or an embryo, and the molecules with the segments could come
from there. This test cannot tell.

As far as we could find, the Sanger Institute has not published its own analysis of these
animals. We report only the answer to our question, and not the genomes we assembled.

## Do the same few nuclei hold all the segments?

There are two possibilities. A few nuclei keep the whole genome with all its segments, and
the others have lost them. Or each segment comes and goes on its own, and every nucleus
holds a different few. Counting molecules cannot tell them apart.

**Contacts can.** A public library of the founding clone
([SRR13348925](https://www.ebi.ac.uk/ena/browser/view/SRR13348925)) records which pieces of
DNA lay side by side in a nucleus. Two segments on different chromosomes can only touch in
a nucleus that holds both.

![Dot plot of three kinds of meetings. Two segments met 15 times, 21 times more often than by chance. One group of nuclei predicts 13 times. Ordinary differences met as often as chance.](/showcases/rotifer-dna-segments/nuclei.svg)

- **Two segments met 15 times, where chance gives 0.7.** If the same nuclei held all the
  segments, 9.5 meetings would be expected.
- **By our rules this is unresolved.** They ask that at least 10 meetings be expected, so
  that no verdict rests on too small a library. We missed that by a little. We wrote the
  limit before the count and do not move it afterwards.
- **Ordinary differences met as often as chance**, 19 times against 19.9. A segment and an
  ordinary difference met 14 times against 6.9, which we cannot explain.
- **Separate code points the same way**, with a smaller excess: 20 meetings against 3.6.

The count points to a few nuclei that keep many segments at once. DNA of one kind can also
gather in one corner of a nucleus, and this library cannot exclude that. We found no other
public library that could repeat the test.

## Do two species have the same segments?

Both versions on one chromosome copy could also mean that segments **jump in** again and
again, as mobile pieces of DNA do. A new arrival would not sit at the same place in another
species. An old segment would, and its letters would have changed since the two species
separated.

We compared two of the wild *Adineta*, one from Svalbard and one from Norway, which the
archive lists as separate species. The rules were public before any segment was compared.

![Two panels. A third of the rare segments of each species are rare again at the same place in the other, and almost no ordinary difference is. In four wild animals, the ends of the segments fit the pattern of Adineta vaga in 97 to 100 percent of the comparisons.](/showcases/rotifer-dna-segments/species.svg)

| Looked up | Same segment, rare in both | Ordinary differences |
| --- | ---: | ---: |
| Svalbard's segments in the Norway animal | 105 of 300 | 2 of 798 |
| Norway's segments in the Svalbard animal | 116 of 388 | 0 of 1,024 |

- **Many segments are older than the split between the two species.** Most molecules lack
  them in both, and yet neither species has lost them for good. Removal from most copies in
  every generation would do that.
- **The typical shared segment has changed since then**, at about 3 letters in 100. A mix-up
  of samples would leave them all identical. Some are: 13 of the 105 and 18 of the 116, which
  we cannot explain. The result holds without them.
- **The ends of the segments look alike** in all four wild animals tried, from two genera, and
  follow the pattern of *A. vaga*. This confirms Anthropic's report on other data.
- **Two thirds were not found again.** Some were missed, because a rare version is easily
  overlooked. Others may have come or gone since the split.
- **Separate code agrees**: 100 of 287 and 109 of 370, against 2 of 498 and 0 of 650.

The two species are close relatives. If they still exchanged DNA, a shared segment could be
younger than their split. More distant pairs share too few places to decide.

## Do small RNAs mark the segments?

Small RNAs are very short molecules that guide a cell's proteins to matching stretches of DNA
or RNA. In *Paramecium*, a single-celled organism that cuts segments out of its DNA, they
[help to find the pieces to remove](https://doi.org/10.1093/nar/gku619). If rotifers did the
same, small RNAs might gather at the edges of the segments or inside them.

We searched two public files of small RNAs from *A. vaga*
([PRJNA313073](https://www.ebi.ac.uk/ena/browser/view/PRJNA313073)), made by
[Rodriguez and Arkhipova](https://doi.org/10.1534/genetics.116.186734) for a study of mobile
DNA and foreign genes. Of our 543 segments, 327 could be paired with an ordinary difference of
similar length and composition. The rules and the pairs were public before we opened the files.

| Small RNAs in both files | Segments | Ordinary differences |
| --- | ---: | ---: |
| At the left edge | 1 of 327 | 1 of 327 |
| At the right edge | 2 of 327 | 5 of 327 |
| Inside | 15 of 327 | 19 of 327 |
| In the DNA just beside | 7 of 327 | 18 of 327 |

A place counts when each file has at least four small RNAs there, of at least two different
sequences.

- **There is no clear sign that small RNAs mark the segments.** None of the 12 comparisons we
  had planned passed our limit.
- **A few segments hold many small RNAs, but most hold none.** Those few make the total inside
  the segments higher than inside their ordinary partners. Pair by pair it is not so. In the
  first file the segment had more in 28 pairs and less in 45, and in the second more in 29 and
  less in 54. The other pairs were tied.
- **The search does find small RNAs where they are expected.** Mobile DNA has about five times
  as many as the insides of the segments, for the same length. Animals use small RNAs to keep
  mobile DNA quiet, so even an excess at the segments would not have shown cutting.
- **This does not rule them out.** Small RNAs could act at a few places, or for a short time in
  a few cells, and samples of whole animals could hide that. We also cannot check that these
  animals carried the same segments.
- **The two files count as one.** The archive lists them under a single sample. We had said in
  advance that they could give a clue at most.

Separate code gave the same counts.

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
- **Half of the test on single eggs could not be decided.** It asked for three lines with new places
  where a chromosome copy is lost, and only one was left.
- **The test on nuclei ended unresolved.** The library holds a little too few contacts for
  the limit we had set.
- **The test on small RNAs ended unresolved.** No planned comparison passed, and one sample
  cannot settle the question.
- **Two of the eight wild animals could not be used.** Their DNA did not match the first
  animal of their group.
- **One place counted by our rules was false.** The rules gave 9 of 9 on long molecules.
  At one place the reads belonged to another piece of DNA, so we report 8 of 8.
- **The first two results come from second analyses.** They accept two lines and require
  every line to agree. We wrote their rules after learning how many places each line
  offered, which is why we call the study exploratory. We committed them before
  searching any descendant for segments.

## Limits

- **It does not show cutting**, when it would happen, or in which cells. Segments put
  back again at the same places would also leave two versions. Anthropic reports
  that water fleas, used as a comparison, also kept two forms.
- **Few kinds of animals.** Everything about lost copies and proportions comes from one
  clone and one laboratory. Its candidates come from one long-read culture, and every
  deciding line was read in one sample after the loss, except P500_C18_E3, which was read
  twice. Of the three wild groups, two belong to the same genus, *Adineta*. The third
  rests on a single animal with few places.
- **One animal per tube is what the archive says.** Two wild animals of the same clone in
  one tube would look like one.
- **"The same proportion" is a wide measure.** It allows 2.5 times either way. In three
  of the 20 lines the segments are about twice as common as in the founding animals.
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

- **Eggs against bodies.** Several egg and body samples from the same animals, read the
  same way, would show whether egg cells keep the segments. No public data of that kind
  is known to us.
- **More contacts.** A second library of the same clone, read more deeply, should give the
  verdict on nuclei that this one could not.
- **One cell at a time.** Reading single cells of one animal would show whether the
  segments sit together in a few of them.
- **Small RNAs from independent samples.** DNA and RNA from the same animals would show whether
  small RNAs gather at the segments those animals carry.

## What Liatir handled

Every step that decides the result ran in released Liatir 1.2.0, as a Plugin written
for this study, on rented servers. Liatir has no program that assembles genomes, so for
the wild animals the Plugin started an outside one, hifiasm. The checks with separate
code and most figures used the saved outputs. The [technical package](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60)
has the rules, code, file checksums, counts at every place and run logs.
[Earlier tests](https://github.com/Liatir/liatir-app/blob/main/showcases/claude-conjectures/report/60.md),
including the failed one, are kept beside it.
