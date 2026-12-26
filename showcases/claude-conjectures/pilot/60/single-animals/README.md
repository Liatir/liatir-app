# 60 · does one adult animal hold both forms?

26 December 2026 · [Study](../../../report/60.md) · [Last test, on long molecules](../long-molecules/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Draft. The limits below are provisional until a trial on animals that never decide has ended. No animal that finds or decides has been opened for segments.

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

If the forms are made again in every animal, the others show both at the same places. A rare mutation, a laboratory error or a mistake in the assembled genome would not repeat.

## Rules

They are in [rules.js](src/rules.js).

1. **Genome.** Built with hifiasm from the first 8 billion letters of the first animal. Only pieces of at least 100,000 letters count, and only those with the main depth (0.5–1.5 times the usual) and two chromosome copies in at least half of 1,000 evenly spaced places. That leaves out bacteria and food.
2. **One molecule counts once.** Reads whose two ends agree within 10 letters are copies made before sequencing.
3. **Two chromosome copies.** Told apart at each place by the letters that sit together on the same molecules, from at least 10 differences. A molecule votes only if at least two differences on **each** side of the site agree at 90% on one copy. A molecule that switches copy, as two joined pieces would, does not vote.
4. **Sites.** Segments of 100–10,000 letters. A *candidate* has both forms on one copy, with at least 4 molecules and 3% for the rarer one. A *control* is an ordinary difference, with one form on each copy.
5. **Candidates must also pass these checks:**
   - The segment is the **rarer** form on both copies, on at most 25% of the molecules. Copying DNA in the laboratory can skip a stretch, but it cannot invent one. A hidden extra copy of the place in every cell would give a third or more.
   - At most a tenth of the segment's 25-letter words lie elsewhere in the genome.
   - Molecules with and without the segment go on **equally far** beside it. Those with it reach at least 2,000 letters on each side, and their median reach is at least half that of the others. The [last test](../long-molecules/README.md#one-of-the-nine-loci-is-false) had a false locus that this rejects.
6. **One place, one vote.** Sites within 20,000 letters are one locus, represented by the one that most molecules cross.
7. **Which loci count in a deciding animal.** Depth decides, never what is seen. Both copies need at least 8 molecules. A candidate counts when at least 6 molecules with the segment are expected from its share in the first animal, both copies together. A control counts from 20 molecules. Either is dropped when over 20% of its molecules show something else.
8. **Both forms in a deciding animal.** Molecules of the rarer form are counted on each copy and added up. An ordinary difference leaves none on either copy. At least 3 are needed, and at least 2%. A candidate must again have the segment on at most 25% of each copy, and equal reach. A candidate with two forms that fails there is *unclear* and counts against the idea.

**Decision**

An animal counts with at least 5 candidates and 5 controls. It shows *both forms* when at least 75% of its candidates and at most 20% of its controls have both, and *one form* when at most 10% of its candidates do anything else.

| Result | Condition |
| --- | --- |
| **One animal holds both forms** | At least 5 deciding animals from 2 groups count, and 75% of them show both forms. p < 0.01 in an exact test stratified by animal. The tardigrade stays at or under the control limit |
| **It does not** | The same animals count, and 75% of them show one form |
| **Unresolved** | Anything else |

**No second set of rules on these animals.** Two earlier tests stopped for too few places and needed one. This one will not get it.

**Reported beside the result, not decided:** whether neighboring segments stay together on one molecule, whether the rare segments of one animal share one typical share, which animals of a group are the same clone, how often a place shows a third version, how often copying skipped a segment, and which differences the molecules with a segment share beside it.

## What a result can mean

- **Both forms** would show that they differ **inside one animal**, in more than one species, with data from another laboratory. An adult can carry an egg or an embryo, so the intact copies could sit there. That fits the idea.
- **Two animals of one clone in one tube** would look like one animal. The archive registers one specimen per sample, and this test cannot check it.
- It would **not** show cutting, when it happens, or which cells differ.
- **One form** would mean that the difference seen in cultures lies between animals.

## Checks before the data

- **Decision rules.** [check.mjs](check.mjs) tests every verdict on invented molecules, and also the removal of copied molecules, molecules that switch chromosome copy, a third version of a place and unequal reach.
- **Artificial animals.** [fixture.mjs](fixture.mjs) builds five animals with known answers, whose DNA was copied before sequencing. Among the copies, 30% skipped a segment. In released Liatir 1.2.0, 28 of 30 planted candidates and 26 of 26 ordinary differences were found, and nothing else. All planted traps were rejected: false neighbors, extra copies of a place, mobile elements, repeats, and segments missing from a few molecules.

| Artificial animal | Candidates with both forms | Controls with both forms | Third version of a place |
| --- | ---: | ---: | ---: |
| Holds both forms | 25 of 26 | 0 of 26 | 0% of places |
| Holds one form | 0 of 26 | 0 of 26 | 0% |
| A more distant animal, both forms | 27 of 27 | 0 of 26 | 0% |
| Two animals in one tube | – | – | 100% |

- **One defect found this way.** The assembler kept the two chromosome copies in separate pieces, because it misjudged how often the genome had been read. The Plugin now passes it the depth that it had measured itself.
- **Separate code.** [recheck.py](recheck.py) repeats the decision from the saved molecules and agrees with the Plugin. It can also look for the words of each segment in the raw letters of every read.
- **Trial.** Two animals that never decide and the *A. vaga* culture set the limits. Their numbers are not shown yet. In the other animals the trial read only depth, relatedness and copies, never segments.
