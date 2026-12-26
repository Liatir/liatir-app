# 60 · other lines grown from one egg: one genome, and the same share as before?

26 December 2026 · [Study](../../../report/60.md) · [Last test, on long molecules](../long-molecules/README.md) · [Test on single animals](../single-animals/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Rules fixed on 26 December 2026, after reading depth and markers of all lines and before opening any line for segments. The first question [cannot be decided](#what-depth-and-markers-already-tell) with new places. The second can. Results will follow.

## Question

The [last test](../long-molecules/README.md#seen-while-checking-not-planned) read one line, P500_C18_E3, and showed two things that nobody had planned to look for. This test asks them again **as a plan, in other lines of the same clone**:

1. **One genome or two?** Where a line has lost one of its two chromosome copies, do DNA fragments that carry a segment ever show the **lost** copy? If the segments sat on a second inherited genome that came through the egg beside the first, they would. If one genome gives rise to both forms, they never do.
2. **The same share as before?** At each place, is the share of molecules with the segment **the same as in the founding culture**? One egg with an ordinary difference passes on one form, which leaves 0% or 100%.

Anthropic's own test of the first question was inconclusive. For the second, it reported both forms in all 22 lines, without this comparison.

## Lines

The 22 lines of Houtain et al. (PRJNA929432) were kept for up to 133 generations, and each generation came from a **single egg**. The [file list](../../../datasets/60/single-eggs.csv) has their 38 usable short-read libraries and the founding culture. H2B4 at generation 62 is left out because its authors excluded it for uneven coverage.

P500_C18_E3, where the two findings were made, is not used. Same clone, so this test adds firmness, not breadth.

## Rules

They are in [rules.js](src/rules.js).

1. **Sites.** Found over all six chromosomes in the accurate long reads of the founding culture, with the [rules of the test on single animals](../single-animals/README.md#rules): both forms on one copy, the segment on at most 25% of each copy, its letters nowhere else in the genome, and molecules that reach equally far. Sites within 20,000 letters are one locus. Up to 600 ordinary differences serve as controls.
2. **Short reads.** Each form and each chromosome copy is recognized by exact words of 25 letters that name one place in the genome, as in the [first test](../two-forms/README.md). A fragment counts once.
3. **Confirmed places.** Both forms must also be in the short reads of the founding culture, with the segment still at 25% or less. No line is opened for segments before that.
4. **Lost copies.** From single-letter differences alone, in windows of 50,000 letters. A window is lost when at most 10% of its markers still show both letters. A second genome that kept both copies would leave a little of the lost letter, so up to 10% of it does not count as a copy still there. Otherwise this rule would hide what the first question looks for.
5. **Samples of one line** are added together.
6. **Only new places decide.** Where an earlier test read the segments of the same line, the place is reported apart.

**First question.** For each line, the fragments with a segment that sit beside a marker of the lost copy are added up. Two inherited genomes predict how many there should be: the founding culture says how the segments split between the two copies. A line counts when that prediction is at least 5 fragments.

| Result | Condition |
| --- | --- |
| **One genome** | At least 3 lines count. All together they show at most 10% of the predicted fragments, and so do 75% of the lines one by one |
| **Two genomes** | At least 3 lines count, and together they show at least 50% of the prediction |
| **Unresolved** | Anything else |

**Second question.** A place counts in a line when at least 6 fragments with the segment are expected from its share in the founding culture. Its share is *the same* within a factor of 2.5 either way, and *settled* when it fell under a tenth of the old share or rose to 40% or more. A line counts from 20 such places.

| Result | Condition |
| --- | --- |
| **The share is kept** | At least 15 lines count, and in 75% of them at least 75% of the places have the same share |
| **It settled, as ordinary inheritance predicts** | At least 15 lines count, and in 75% of them at least 75% of the places settled |
| **Unresolved** | Anything else |

**Reported beside the result, not decided:** the places read by earlier tests, whether ordinary differences settle where a line lost one copy, how the shares of all places of a sample move together, as if one dial moved them, and whether the places that are common in the founding culture stay the common ones.

## What depth and markers already tell

The founding culture was read first. In its long reads the Plugin found 557 candidates and locked them with 600 controls. Its short reads confirmed **543 candidates and all 600 controls**. The markers and depth of the 22 lines then say how many of those places can count ([estimate.mjs](estimate.mjs)). No line was opened for segments.

- **First question: unresolved, whatever the lines show.** Nine lines lost one copy over at least 100,000 letters. Those stretches hold 57 confirmed candidates, and earlier tests had already read 56 of them in the same lines. **One new place** is left, in D5C3, and 3 lines are needed. The Plugin still counts the places read before. Earlier tests [reported](../one-copy/README.md#result-of-the-second-analysis-both-forms-persist-on-a-single-copy) most of those fragments without a rule for them, so they are not new evidence.
- **Second question: enough data.** 19 lines have at least 20 new places that are deep enough, 18 of them over 200. D2A1, D3A1 and D4A3 were read too thinly. The minimum was raised from 10 lines to 15.

## What a result can mean

- **One genome** would exclude the last inherited explanation in these stretches: two genomes, one with and one without the segments, handed down side by side. It would also exclude contamination by ordinary animals of the clone, which would bring the lost copy with them.
- **The same share** would mean that the amount of each form is set again in every generation, place by place. Two groups of animals mixed in every culture would have to return to the same mixture after every single egg.
- It would **not** show cutting, its timing or the cells involved. It would not show whether other clones or species do the same.

## Checks before the data

- **Decision rules.** [check.mjs](check.mjs) tests every verdict on invented counts.
- **Artificial reads.** [fixture.mjs](fixture.mjs) builds the founding culture and four lines on 2 million real letters of chromosome 6. In released Liatir 1.2.0, 33 of 42 planted candidates and 18 of 20 controls were found and confirmed, and nothing else was. All four lines were called right:

| Artificial line | Fragments with a segment on the lost copy | Predicted by two genomes | Places with the same share |
| --- | ---: | ---: | ---: |
| Keeps every share | – | – | 33 of 33 |
| Settled on one form | – | – | 0 of 33 |
| Lost a copy, one genome | 0 | 148 | 27 of 27 |
| Lost a copy, a second genome keeps both | 274 | 261 | 27 of 30 |

- **Separate code.** [recheck.py](recheck.py) repeats both decisions from the saved counts and agrees with the Plugin.
