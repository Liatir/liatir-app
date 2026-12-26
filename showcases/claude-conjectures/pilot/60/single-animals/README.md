# 60 · does one adult animal hold both forms?

26 December 2026 · [Study](../../../report/60.md) · [Last test, on long molecules](../long-molecules/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Positive, under rules published before any animal that finds or decides was opened for segments. In **six of six** wild animals that count, one adult has molecules with and without the segments on the **same chromosome copy**. The difference exists inside single animals, and not only in *A. vaga*.

- One of the three groups rests on a single animal with few places. The other two belong to *Adineta*, like *A. vaga*.
- An adult can carry an egg or an embryo, so this does not say which cells differ. It does not show cutting.

## Question

Some DNA molecules of *Adineta vaga* carry a segment that others lack, on the same chromosome copy. Every sample so far was a **culture of many animals**. Two groups of animals, with and without the segments, would look the same.

One animal grows from one egg. If **one adult** has molecules with and without a segment on the same chromosome copy, the difference arose inside that animal.

## Animals

The Sanger Institute sequenced single wild rotifers and tardigrades from water holes on glaciers in Svalbard and southern Norway, in accurate reads of 8,200–9,900 letters on average (PRJEB63369). The archive registers every sample as `WHOLE ORGANISM`, `adult`, with a specimen number of its own. One sequencing run per animal is used ([file list](../../../datasets/60/single-animals.csv)).

| Group | Finds the sites | Decides |
| --- | --- | --- |
| *Adineta* NORD6 | a | b, c, d |
| *Macrotrachela* LONGA1 | a | b, c, d |
| *Adineta* AUS7 | a | b, c |
| Tardigrades, *Pilatobius* sp. | a | b, as a comparison |
| *Macrotrachela* AUS9, *Philodina* SVEN1, *A. vaga* culture | Trial only, never in the decision | |

**Tardigrades** came from the same project and the same glaciers and were sequenced in the same way. If amplification or sequencing created the two forms, they should show them too. They check the laboratory method. They do not prove that tardigrades never remove DNA.

## Design

**Find in one animal, decide in others.** The first animal of a species gives a genome, built from its own reads, and a locked list of sites. The other animals of that species are then read at those sites only.

If the forms are made again in every animal, the others show both at the same places. A rare mutation, a laboratory error or a mistake in the assembled genome would not repeat. The animals of a group may be different clones, and an animal whose molecules do not fit the first genome drops out by depth.

## Rules

They are in [rules.js](src/rules.js).

1. **Genome.** Built with hifiasm from the first 8 billion letters of the first animal. Only pieces of at least 100,000 letters count, and only those with the main depth (0.5–1.5 times the usual) and two chromosome copies in at least half of 1,000 evenly spaced places. That leaves out bacteria and food.
2. **One molecule counts once.** Reads whose two ends agree within 10 letters are copies made before sequencing.
3. **Two chromosome copies.** Told apart at each place by the letters that sit together on the same molecules, from at least 10 differences. A molecule votes only if at least two differences on **each** side of the site agree at 90% on one copy. A molecule that switches copy, as two joined pieces would, does not vote.
4. **Sites.** Segments of 100–10,000 letters. A *candidate* has both forms on one copy of at least 20 molecules, with at least 4 molecules and 3% for the rarer one. A *control* is an ordinary difference, with one form on each copy.
5. **Candidates must also pass these checks:**
   - The segment is the **rarer** form on both copies, on at most 25% of the molecules. Copying DNA in the laboratory can skip a stretch, but it cannot invent one. A hidden extra copy of the place in every cell would give a third or more.
   - At most a tenth of the segment's 25-letter words lie elsewhere in the genome.
   - Molecules with and without the segment go on **equally far** beside it. Those with it reach at least 2,000 letters on each side, and their median reach is at least half that of the others. The [last test](../long-molecules/README.md#one-of-the-nine-loci-is-false) had a false locus that this rejects.
   - The molecules with the segment share **no second difference** that the others of their copy lack. Otherwise they come from another version of the place, such as a second piece of the genome or a second animal, and not from this copy.
   - Copying does not explain it. Where one molecule was read several times, its copies keep the segment in at least a third of the cases.
6. **One place, one vote.** Sites within 20,000 letters are one locus, represented by the one that most molecules cross.
7. **All sites of an animal are counted together.** The trial showed that these animals have too few molecules to judge most places alone. A place counts when both copies have at least 8 molecules, and at most 20% of its molecules show something else.
8. **What is counted.** Molecules that carry the segment on a copy where most lack it. An ordinary difference gives none, whichever copy has the segment. Molecules that also share other differences of their own do not count, as in rule 5. The same count over the ordinary differences shows how often the method errs.
   - *Expected* is the number of such molecules if the animal had the shares of the first one.
   - *Amount* is found over expected.
   - *Spread* is the number of places that show at least one, over the number that this amount would reach by chance. A few places with many molecules give a low spread.
9. **One animal per sample.** A place has a third version when at least 3 molecules of one copy share two differences from the rest, and at least half of the molecules with either one carry both. Pieces of a genome that exist twice give some such places in every animal. A second animal of another clone gives them nearly everywhere. A sample with a third version at more than half of its places does not count.

**Decision**

An animal counts with at least 10 candidates, 10 controls and 30 expected molecules.

| One animal | Condition |
| --- | --- |
| Both forms | Amount at least 0.25 and spread at least 0.5. At most 20% of its controls show such a molecule |
| One form | Amount at most 0.1 |
| Mixed | Anything else |

The amount may be lower than in the first animal, because animals can hold different numbers of eggs. Another clone may also lack a segment altogether at some places, so half of the expected places are enough.

| Result | Condition |
| --- | --- |
| **One animal holds both forms** | At least 5 deciding animals from 2 groups count, and 75% of them hold both forms. p < 0.01 in an exact test of candidates against controls, stratified by animal. The tardigrades do not show the same (below) |
| **It does not** | The same animals count, and 75% of them hold one form |
| **Unresolved** | Anything else |

**Tardigrades.** They show the same, and the result is then unresolved, if the deciding one counts and has an amount above 0.1, or if the first one holds more than a fifth of the candidates per million letters of the poorest deciding group.

**No second set of rules on these animals.** Two earlier tests stopped for too few places and needed one. This one will not get it.

**Reported beside the result, not decided:** how many candidates each first animal holds per million letters, beside *A. vaga* read as thinly, whether neighboring segments stay together on one molecule, whether the rare segments of one animal share one typical share, which animals of a group are the same clone, the decision without groups whose genome often has a third version of a place, how often copying skipped a segment, and which differences the molecules with a segment share beside it.

## What a result can mean

- **Both forms** would show that they differ **inside one animal**, in more than one species, with data from another laboratory. An adult can carry an egg or an embryo, so the intact copies could sit there. That fits the idea.
- **Two animals of one clone in one tube** would look like one animal, and this test cannot check it. The archive registers one specimen per sample. Two animals of different clones would be caught by rule 9.
- It would **not** show cutting, when it happens, or which cells differ.
- **One form** would mean that the difference seen in cultures lies between animals.

## Checks before the data

- **Decision rules.** [check.mjs](check.mjs) tests every verdict on invented molecules, and also the removal of copied molecules, molecules that switch chromosome copy, a third version of a place, two animals in one sample and unequal reach.
- **Artificial animals.** [fixture.mjs](fixture.mjs) builds five animals with known answers, whose DNA was copied before sequencing. Among the copies, 30% skipped a segment. In released Liatir 1.2.0, 28 of 30 planted candidates and 26 of 26 ordinary differences were found, and nothing else. All planted traps were rejected: false neighbors, extra copies of a place, mobile elements, repeats, and segments missing from a few molecules.

| Artificial animal | Molecules with a segment, found of expected | Candidates that show one | Controls that show one | Third version of a place | Call |
| --- | ---: | ---: | ---: | ---: | --- |
| Holds both forms | 485 of 463 | 28 of 28 | 0 of 26 | 0% of places | Both forms |
| Holds one form | 0 of 478 | 0 of 28 | 0 of 26 | 0% | One form |
| A more distant animal, both forms | 464 of 486 | 28 of 28 | 0 of 26 | 0% | Both forms |
| Two animals in one tube | 501 of 482 | 28 of 28 | 0 of 26 | 100% | More than one animal |

- **One defect found this way.** The assembler kept the two chromosome copies in separate pieces, because it misjudged how often the genome had been read. The Plugin now passes it the depth that it had measured itself.
- **Separate code.** [recheck.py](recheck.py) repeats the decision from the saved molecules and agrees with the Plugin. It can also look for the words of each segment in the raw letters of every read.
- **Few molecules.** [power.mjs](power.mjs) cuts the *A. vaga* culture into two sets of molecules that share none, one to find the sites and one to decide, each as thin as a wild animal. The rules gave the known answer at every depth tried.
- **Trial.** Two animals that never decide and the *A. vaga* culture set the limits ([numbers](#trial)). In the other animals the trial read only depth, relatedness and copies, never segments.

## Result

**One animal holds both forms on one chromosome copy.** *Found*, *amount* and *spread* are defined in [rule 8](#rules).

| Animal | Molecules with a segment, found of expected | Amount | Candidates that show one | Controls that show one | Spread | Third version of a place | Call |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| NORD6-b | 1,175 of 1,876 | 0.63 | 215 of 247 | 3 of 428 | 0.90 | 3% | Both forms |
| NORD6-c | 1,197 of 1,612 | 0.74 | 189 of 233 | 2 of 502 | 0.83 | 4% | Both forms |
| NORD6-d | 1,011 of 1,685 | 0.60 | 210 of 250 | 2 of 420 | 0.88 | 5% | Both forms |
| AUS7-b | 1,079 of 1,634 | 0.66 | 239 of 331 | 2 of 705 | 0.79 | 3% | Both forms |
| AUS7-c | 1,427 of 1,645 | 0.87 | 284 of 340 | 0 of 713 | 0.87 | 2% | Both forms |
| LONGA1-c | 116 of 158 | 0.73 | 27 of 34 | 0 of 26 | 0.86 | 46% | Both forms |
| **All six** | **6,005 of 8,610** | **0.70** | **1,164 of 1,435** | **9 of 2,794** | | | |
| LONGA1-b, LONGA1-d | – | – | – | – | – | – | Too few loci |
| Tardigrade TARDI-b | – | – | – | 0 of 212 | – | 13% | Too few loci |

![Dot plot of six animals. In each, 72 to 87 percent of the places with a segment show both versions on one chromosome copy, and under 1 percent of the controls do. The tardigrade has no such place.](../../../../../docs/public/showcases/rotifer-dna-segments/single-animals.svg)

- **Chance.** If candidates and controls behaved alike, the contrast in LONGA1-c would have a probability of 6 × 10⁻¹¹. In each of the other five it is below 10⁻¹²⁸. Places on one chromosome share a history, so this does not count independent events.
- **The places repeat in animals of other clones.** Two animals of one clone would share nearly all the differences between their two chromosome copies. Those of a group share 7–35%. The segments were located in one animal, and others that are not its clone hold both forms at the same places.
- **Two LONGA1 animals do not fit the first one.** At the places read, LONGA1-c has 46,693 reads, LONGA1-b 4,816 and LONGA1-d 3,442. They are probably another species under the same provisional name. They dropped out by depth.
- **LONGA1-c is the weakest animal.** It has few places, and a third version at 46% of them, close to our limit of 50%. Without its group, five animals of two groups are left, all with both forms. That is exactly the minimum, and the verdict is the same.

### Tardigrades

The first tardigrade holds **no candidate** in the 53 million letters searched, beside 270 ordinary differences. The deciding one therefore had only controls to show, and shows a segment molecule at none of them. Rotifers read about as deeply hold many:

| Animal that finds | Molecules on each copy | Candidates | Per million letters |
| --- | ---: | ---: | ---: |
| *A. vaga* culture, thinned | 40 | 311 | 3.6 |
| | 30 | 211 | 2.5 |
| | 20 | 78 | 0.9 |
| AUS7-a | 44 | 353 | 3.8 |
| NORD6-a | 42 | 266 | 3.0 |
| AUS9-a, trial only | 30 | 208 | 1.9 |
| **Tardigrade TARDI-a** | **28** | **0** | **0** |
| LONGA1-a | 20 | 75 | 0.7 |
| SVEN1-a, trial only | 11 | 1 | 0.01 |

So the way this project copied and sequenced single animals does not create the pattern by itself. SVEN1-a was read too thinly to say anything: the rules ask for 20 molecules on a copy. For the thinned culture the table gives the candidates that also had enough molecules to decide, so slightly fewer than were found.

## Beside the result

The rules asked to report these, not to decide on them.

- **Neighboring segments stay together** on one molecule, in 13 of 13 pairs with enough molecules in the three groups. In AUS9 it is 1 of 2, and in the *A. vaga* culture 179 of 216.
- **The segments are rare.** They are on 6–8% of the molecules at these places, and on 4–7% at a typical one. Single places have too few molecules to say whether they all share one value.
- **Copying seldom skipped a segment.** Of 2,268 molecules that were read more than once and carry one, 2 had a copy without it.
- **No candidate had to be left out for a third version.** At none do the molecules with a segment share two differences that the others of their copy lack.

## What this shows, and what it does not

- **It shows** both forms inside single animals, in groups that the archive lists as separate species, from another laboratory. Two groups of animals in one culture were the last way to place the difference between animals, and they cannot explain this.
- **An adult can carry an egg or an embryo.** The molecules with the segments could come from there. That fits the idea of Anthropic and Houtain, and nothing here tests it.
- **One animal per tube is what the archive says.** Rule 9 would catch animals of two clones. Two animals of the same clone, one with and one without the segments, would look like one. That would have to be so in all six tubes.
- **It does not show cutting**, when it would happen, or in which cells.
- **The animals are wild and their names provisional.** Whether NORD6 and AUS7 are two species is the archive's statement, not our finding.

## Trial

- **Known places.** The method, without knowing the lines, found 50 of the 58 places of *A. vaga* that earlier tests had confirmed and that fit the new rules (86%, at least 80% required).
- **Depth.** The plan wanted 40 molecules on each copy of a typical place. AUS9 had 30 and SVEN1 11. For this case the plan foresaw counting all sites of an animal together, and the rules do so.
- **Third version of a place.** The plan wanted none in a trial animal. The first form of this rule found one at 64% of the places of the *A. vaga* culture, which is a single clone, so the rule was wrong. The final form gives 11% there, 1% in AUS9 and 13% in SVEN1. Pieces of a genome that exist twice cause some in every animal, so the limit is half of the places. Two artificial animals in one tube gave 100%.
- **Genome.** 80% of the letters assembled for AUS9 and 56% for SVEN1 lie in pieces of at least 100,000 letters. More than half was required.
- **Copies.** The DNA had been copied before sequencing. Among the reads at the places measured, 19–50% were copies of a molecule already seen.
- **Known answer.** The *A. vaga* culture, thinned to 11–30 molecules on each copy to decide, gave *both forms* at all five depths tried, with an amount of 0.84–0.92 and at most one control.

## Checks on the result

- **Separate code** ([recheck.py](recheck.py)) gives the same counts for every animal and the same verdict.
- **Raw letters.** The same program went back to the reads. Molecules said to carry a segment hold a median of 49–70% of its 15-letter words, and the others hold none. Beside the segment, 749,448 of their letters fit their own chromosome copy and 653 the other one.
- **One run, one decision.** Nothing was changed after the animals were opened.

## Data and credit

The reads were produced by the **Wellcome Sanger Institute**, project [PRJEB63369](https://www.ebi.ac.uk/ena/browser/view/PRJEB63369). The run of each animal is in the [file list](../../../datasets/60/single-animals.csv). The archive calls the project part of a pre-publication release. On 26 December 2026 Europe PMC held no paper that names it, and the archive no assembly in it.

We therefore publish **only the answer to our question**: the counts at every place ([decide.json.gz](results/decide.json.gz)) and the [logs](results/run.txt). The assembled genomes, the letters of the segments and the lists of molecules stay unpublished. The code makes them again from the public reads, and [their SHA-256](results/records.sha256) are recorded.

## Computing

Four rented RunPod servers without a graphics card, with 8, 32, 16 and 16 processors, [setup.sh and fetch.py](../other-lines/server/) of an earlier test, [server/](server/) and [run.sh](run.sh). Plugin 1.0.0, bundle SHA-256 ea51cafa11846e3f1f004702e9f4efc0f7c658bfab7ec51114f174dc84fc715a, in released Liatir 1.2.0. Genomes were assembled with hifiasm 0.25.0.

- **Order of events, 26 December, UTC.** The rules were pushed at 04:10 (4abb3c60). The search for segments began after that, and the first list of sites was locked at 04:14. The decision ran at 04:53.
- **Held back.** The result was shown to the study's owner first and published the same day, after they agreed. Commit 3e750d66 records that it was finished and waiting.
- **Cost.** About $9, with the artificial data and the trial. All servers were deleted after the copies were verified.
