# 60 · both forms and their neighbors on single long molecules

25 December 2026 · [Study](../../../report/60.md) · [Test on a single copy](../one-copy/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Rules fixed. Neither Nanopore library has been searched for segments yet.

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
