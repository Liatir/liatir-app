# 60 · both forms and their neighbors on single long molecules

25 December 2026 · [Study](../../../report/60.md) · [Test on a single copy](../one-copy/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Both questions have a **positive** answer under rules published before the reads were searched. Both forms sit on whole molecules of the one copy left, at **8 of 8** real candidate loci and 0 of 11 controls. A ninth locus also counted under the rules, and it is [false](#one-of-the-nine-loci-is-false). Neighboring segments are kept or missing together in 4 of 5 pairs. **No new place could be tested**, so this confirms one line in places already seen. It does not extend the pattern.

## Question

Some DNA molecules of *Adineta vaga* carry a segment that others lack. In line P500_C18_E3 both forms persist where **one chromosome copy is missing**. That was read in short pieces of DNA, which show one edge of a segment at a time.

This test reads the same line in **long molecules**, half of whose letters lie in reads above 20,000. It asks two things:

1. **Whole molecules.** Are molecules with the complete segment, and molecules without it, both there on the one remaining copy?
2. **Neighbors.** Where two such segments lie close together, does a molecule keep or lack **both**, or does each vary on its own?

## Where

All the animals of this line descend from a single egg, laid by an irradiated mother. [Houtain et al., Table S1](https://pmc-oa-opendata.s3.amazonaws.com/PMC13564844.1/sciadv.aee0891_tables_s1_to_s3.zip) lists nine places where the line lost one chromosome copy. This test takes all nine.

| Group | Chromosome: million letters |
| --- | --- |
| **Seen**: read before in the short reads of this line | 1: 7–7.4 · 4: 3–3.4 · 6: 3.8–4.2 · 6: 13–14 |
| **New**: too short for the earlier test | 1: 9.3–9.4 · 2: 6.3–6.5 · 3: 7.8–8 · 3: 13–13.2 · 4: 4.8–5 |

The [file list](../../../datasets/60/long-molecules.csv) has both Nanopore libraries of the line, 123 billion letters, and the accurate long reads used by every earlier test. The two libraries are the same DNA read on two devices. If they agree, that checks the reading, not the biology.

**These animals are not those of the short reads.** [Houtain's 2024 thesis](https://difusion.ulb.ac.be/vufind/Record/ULB-DIPOT:oai:dipot.ulb.ac.be:2013/374034/Details) says that the line was grown for six more months before this sequencing. In that time the missing stretches were partly rebuilt by copying the remaining chromosome. So a cell may again have two copies here, but **both come from the same one**. The inherited difference between the two original copies stays lost.

## Rules

They are in [rules.js](src/rules.js), fixed before either Nanopore library was searched for segments.

1. **Sites.** Found in the accurate long reads of the founding culture, with every limit of the [first test](../two-forms/README.md) unchanged. A *candidate* has both forms on the copy that the line kept. A *control* is an ordinary difference, with one form on each copy.
2. **Where the copy is gone.** From single-letter markers, in windows of 20,000 letters, as in the [single-copy test](../one-copy/README.md). About one Nanopore letter in ten is misread, so a marker counts as single when one letter has at least 85% of the reads, instead of 98%. Both libraries must agree. A stretch needs three such windows.
3. **Stop.** No Nanopore molecule is opened for segments unless at least 6 candidate loci and 6 control loci lie in lost stretches.
4. **Reading a molecule.** It must be aligned 500 letters past both sides of the site and match the kept copy at 90% of at least 5 markers. It *carries* the segment, *lacks* it, or shows *something else*, which does not vote. An added segment must also resemble the known one: at least 15% of its 12-letter words.
5. **Which loci count.** Depth decides, never what is seen. A candidate counts when at least 6 molecules of its rarer form are expected from its share in the founding culture. A control counts from 20 molecules. Either is dropped when over 30% of its molecules show something else.
6. **Both forms.** At least 3 molecules of each, and at least 2% for the rarer one.
7. **Pairs.** Neighboring candidate sites at least 1,000 letters apart, when at least 3 molecules of the rarer form are expected to reach both.

**Decision, both libraries together**

| Question | Result | Condition |
| --- | --- | --- |
| 1 | Both forms sit on whole molecules of the kept copy | At least 6 candidates and 6 controls count. At least 75% of candidates and at most 20% of controls have both forms. p < 0.01 in an exact test stratified by place |
| 1 | The second form disappears | The same numbers count, and at most 10% of candidates have both forms |
| 2 | Neighbors are kept or missing together | At least 3 pairs count. In 75% of them the share with the second segment is at least 50 points higher among molecules with the first than among those without it. p < 0.01 in an exact test stratified by pair |
| 2 | Neighbors vary independently | At least 3 pairs count, and in 75% of them that difference is under 25 points |
| 1, 2 | Unresolved | Anything else |

**Always reported beside the result:** seen and new places apart, and each library alone.

## What a result can mean

- **Whole molecules** would rule out that the earlier result came from joining short pieces. In places of the "seen" group a positive answer is expected, so only the new places add evidence that the pattern occurs there.
- **Neighbors kept together** would mean that something sets the state of a whole stretch at once. Inheritance of the two original copies cannot do that here, because one of them is gone.
- **Two lineages** would still explain it. If the culture split, after that single egg, into animals with and animals without the segments, their molecules would look the same. This test cannot tell a difference between animals from one between cells of an animal.
- It would **not** show cutting, its timing or the cells involved.

## What was known when the rules were fixed

- **All eight candidate loci of the seen places** showed both forms in the short reads of this line.
- **Anthropic already used the larger library, SRR23306593, for neighbors**, over the whole genome. It reports a rare segment on 97% of molecules when both neighbors are present and on 1.5% when both are missing, and adds that such differences "could reflect inherited variation". It does not mention that this line lost chromosome copies. What this test adds is the same question **where only one inherited copy is left**.
- **The method was tried on the accurate long reads** of two stretches examined before (D2B3 on chromosome 1 and H4A4 on chromosome 3), outside Liatir. Three close pairs were found, and all three were kept or missing together. That is the founding culture, not this line.
- **From these Nanopore libraries**, only a small sample was opened, for read length, letter accuracy and the share that aligns.
- **The likely failure is question 2.** From earlier density about 10 candidate loci, 15 controls and only 3 to 6 usable pairs are expected.

## Checks before the data

- **Decision rules.** [check.mjs](check.mjs) tests every verdict on invented molecules, with shallow places, molecules that show something else and a pair with one form left.
- **Artificial reads.** [fixture.mjs](fixture.mjs) builds accurate reads and Nanopore-like reads with 8% errors, one chromosome copy missing over 1.5 million letters, and pairs of segments that are linked or independent. In released Liatir 1.2.0, with both forms kept, 12 of 12 candidate loci and 0 of 8 controls had both forms. Both linked pairs and all four independent pairs were called right. With one form removed, 0 of 12 and 0 of 8 did.
- **Separate code.** [recheck.py](recheck.py) repeats the decision from the saved molecules. It also looks for the words of each segment in the raw letters of each read, without using the alignment. In the artificial data, molecules said to carry a segment hold a median of 44% of its words and the others none.
- **Shared code.** The part that runs tools and checks records moved to [desk.js](../other-lines/src/desk.js). After the move, the single-copy Plugin gives the same records on its artificial data.

## Result

| Place | Candidates with both forms | Controls with both forms |
| --- | ---: | ---: |
| Chromosome 1: 7–7.4 | 2 of 2 | 0 of 4 |
| Chromosome 4: 3–3.4 | 2 of 2 | 0 of 2 |
| Chromosome 6: 3.8–4.2 | 4 of 4 | 0 of 2 |
| Chromosome 6: 13–14 | 1 of 1, [false](#one-of-the-nine-loci-is-false) | 0 of 3 |
| **As the rules count** | **9 of 9** | **0 of 11** |
| **Without the false locus** | **8 of 8** | **0 of 11** |

The exact p is 2 × 10⁻⁴ as the rules count and 7 × 10⁻⁴ without the false locus. Each Nanopore library alone gives the same answer to the first question.

**The new places gave nothing.** In four of the five, fewer than 60,000 letters have lost a copy, which is under our limit. The fifth lost 100,000 letters and holds no candidate. All eight real loci had already shown both forms in the short reads of this line, as stated above.

**Neighbors**

| Chromosome: positions | Distance | Both segments | Only the first | Only the second | Neither | Call |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1: 7,099,032 and 7,125,682 | 26,650 | 3 | 0 | 2 | 107 | Together |
| 1: 7,125,682 and 7,127,007 | 1,325 | 27 | 1 | 166 | 451 | Together |
| 4: 3,299,028 and 3,303,872 | 4,844 | 35 | 0 | 1 | 464 | Together |
| 6: 3,920,778 and 3,932,666 | 11,888 | 13 | 4 | 3 | 265 | Together |
| 6: 4,109,039 and 4,116,173 | 7,134 | 25 | 0 | 440 | 26 | Independent |

- **Three pairs are plain.** Nearly every molecule has both segments or neither.
- **The second pair is nested.** Almost all molecules with the rarer segment also have the commoner one, but most molecules with the commoner one lack the rarer. So one switch for the whole stretch does not fit. Segments differ in how often they stay.
- **The fifth pair says little.** The second segment is on 95% of molecules. If the two were unrelated, one or two molecules with only the first would be expected, and none was seen.
- With the smaller library alone the answer is the same. With the larger one alone it is unresolved, because only one molecule that reaches both sites of the first pair has its rarer segment. That leaves nothing to compare there, and three pairs of five are too few.

### One of the nine loci is false

At 13,321,530 on chromosome 6 the 46 molecules said to carry the segment **all begin beside it**. Their median reach on that side is 697 letters, against about 10,000 for the molecules without it. None reaches 3,000 letters past both sides, against 66%. They are another piece of DNA that matches only from there on. The short reads of this line and of the founding clone had shown a single form there. Our rule of 500 aligned letters was too weak to reject it.

At the other eight loci, and at their four neighbors, molecules with and without the segment reach equally far on both sides: 65–85% of each go past 3,000 letters. This check was made after seeing the result. A next test should have it in its rules.

## Seen while checking, not planned

**Most places show the same share as before the single egg.** Each line below is a place, with the share of molecules that carry the segment on the kept copy.

| Chromosome: position | Segment length | Founding strain, another culture | This line, short reads | This line, six months later | Same within chance |
| --- | ---: | ---: | ---: | ---: | --- |
| 1: 7,099,032 | 457 | 5% | 6% | 5% | Yes |
| 1: 7,125,682 | 229 | 6% | – | 4% | Yes |
| 1: 7,127,007 | 230 | 34% | 29% | 30% | Yes |
| 4: 3,223,326 | 409 | 11% | 4% | 5% | No |
| 4: 3,299,028 | 316 | 5% | – | 7% | Yes |
| 4: 3,303,872 | 144 | 7% | 8% | 7% | Yes |
| 6: 3,856,895 | 637 | 56% | 22% | 38% | No |
| 6: 3,920,778 | 475 | 6% | 8% | 6% | Yes |
| 6: 3,932,666 | 347 | 6% | – | 5% | Yes |
| 6: 4,045,207 | 228 | 4% | 6% | 5% | Yes |
| 6: 4,109,039 | 153 | 3% | – | 5% | Yes |
| 6: 4,116,173 | 126 | 95% | 90% | 95% | Yes |

One egg with one copy of the chromosome can pass on one form, which would leave 0% or 100%. Two groups of animals that split later could hold any share. They would have no reason to return to the old one at 10 of 12 places. "Same within chance" means p > 0.05 in an exact test between the two cultures. Places enter this study only above 3% in the founding culture, which favors agreement a little at the low end.

**Molecules with the segments have lost the same chromosome copy as the others.** Anthropic left one inherited explanation open: an egg "might carry the two forms as separately inherited genomes", one with the segments and one without. The rarer form would then keep both chromosome copies, unless both genomes had lost the same stretch.

- At the ten sites where one form is under 15%, the founding culture has it on both copies alike: 90 molecules on the copy this line kept, 89 on the other.
- In this line, 308 molecules show the rarer form on the kept copy and **none** on the lost one.
- In all lost stretches, 31,942 molecules match the kept copy and none match the lost one. Another 2,546 fit neither at 90%. In a sample of 92 of these, all have 70–90% kept letters, as expected from misread letters.

So for these three stretches, one inherited genome appears to give rise to both forms. The absence of the lost copy also excludes contamination by ordinary animals of the strain, which would bring it with them.

## What this shows, and what it does not

- **It shows** whole molecules with and without the segments on a single inherited chromosome copy, in one line, at three places.
- **It fits** Anthropic's idea that both forms are made anew from one genome.
- **It does not show cutting.** Segments that are removed and segments that are added back would look alike here.
- **It does not show which cells differ**, or whether egg cells keep the segments.
- **It is one line and one DNA sample.** Neighboring loci share one history, so the p values do not count independent events.

## Checks on the result

- **Separate code** ([recheck.py](recheck.py)) gives the same counts and verdicts. In the raw letters, molecules said to carry a segment hold a median of 75% of its 12-letter words, and the others 1%.
- **The files were read to the end.** The aligned reads match the published numbers: 5,414,923 and 1,838,666.
- **One control comes close.** At 7,197,883 on chromosome 1, 9 of 697 molecules show the rarer form. That is 1.3%, under the limit of 2%.

## Computing

One rented RunPod server without a graphics card (32 processors, 128 GB, $1.47 an hour), with [setup.sh and fetch.py](../other-lines/server/) of the test in other lines and [run.sh](run.sh). Plugin 1.0.0, bundle SHA-256 0286498fff65da86f065b997c8e60b4912d226f955d34c48607de7b1dce0998c, in released Liatir 1.2.0.

- **Order of events, 25 December, UTC.** The rules were pushed at 19:04 (bbbdd5a2) and the server was created after that. The first Nanopore molecule was opened for segments at 19:50 ([log](results/run.txt)).
- **Downloads.** 152 GB in four files, each accepted on its published size and MD5 ([record](results/downloads.txt)).
- **Time and cost.** 49 minutes from renting to the verdict and about $1.25 of the $5 approved. The server was deleted after the copies were verified.

The stage records are in [results/](results/). The Plugin's tables only repeat them and were not copied. The side figures come from [figures.py](figures.py), run outside Liatir on the saved records, except the sample of 92 molecules and the word check, which need the alignments. Build this directory beside `plugin/`, `two-forms/` and `other-lines/`, whose code it imports.
