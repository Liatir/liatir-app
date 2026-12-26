# 60 · other lines grown from one egg: one genome, and the same share as before?

26 December 2026 · [Study](../../../report/60.md) · [Last test, on long molecules](../long-molecules/README.md) · [Test on single animals](../single-animals/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** Two answers, under rules published before any line was opened for segments.

- **The share is kept.** In **20 of 20** lines that count, most places still have the share of molecules with the segment that the founding culture had, after dozens of single eggs in a row.
- **One genome or two: unresolved**, as [announced](#what-depth-and-markers-already-tell). Only one new place could test it, in one line, and three lines were needed.

It is the same clone and the same laboratory as before. This makes the pattern firmer and does not widen it.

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

## Result

### The share of each segment is kept

A place is compared with the founding culture in every line where it is deep enough. That gives 8,617 comparisons at 543 places, none of them read before in that line. *Middle change* is the median of the new share divided by the old one.

| | Comparisons | |
| --- | ---: | ---: |
| Same share, within 2.5 times | 8,286 | 96.2% |
| Between | 330 | 3.8% |
| Settled on one form | 1 | 0.01% |

| Line | Places that count | Same | Between | Settled | Middle change | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| D2A1 | 7 | 7 | 0 | 0 | 0.74 | Too few places |
| D2B3 | 519 | 519 | 0 | 0 | 0.97 | Same share |
| D2C1 | 513 | 510 | 3 | 0 | 1.32 | Same share |
| D2C3 | 495 | 420 | 75 | 0 | 1.88 | Same share |
| D3A1 | 9 | 8 | 1 | 0 | 0.83 | Too few places |
| D3A3 | 531 | 477 | 54 | 0 | 1.78 | Same share |
| D4A3 | 20 | 20 | 0 | 0 | 1.00 | Same share |
| D4B4 | 531 | 399 | 131 | 1 | 2.09 | Same share |
| D5B3 | 59 | 58 | 1 | 0 | 0.96 | Same share |
| D5C1 | 512 | 508 | 4 | 0 | 1.37 | Same share |
| D5C3 | 523 | 515 | 8 | 0 | 1.44 | Same share |
| H2A3 | 537 | 537 | 0 | 0 | 0.95 | Same share |
| H2B4 | 263 | 263 | 0 | 0 | 1.17 | Same share |
| H2C3 | 330 | 313 | 17 | 0 | 0.76 | Same share |
| H3A4 | 508 | 499 | 9 | 0 | 1.45 | Same share |
| H3C4 | 501 | 499 | 2 | 0 | 1.21 | Same share |
| H4A4 | 520 | 520 | 0 | 0 | 1.00 | Same share |
| H4C2 | 476 | 466 | 10 | 0 | 0.85 | Same share |
| H5A2 | 238 | 236 | 2 | 0 | 1.11 | Same share |
| H5A3 | 478 | 468 | 10 | 0 | 0.84 | Same share |
| H5A4 | 511 | 509 | 2 | 0 | 1.24 | Same share |
| H5C2 | 536 | 535 | 1 | 0 | 1.09 | Same share |

- **The segment did not disappear at any of these places.** The one that counts as settled, at 3,771,010 on chromosome 1 in D4B4, rose from 21% to 41%, just over our limit of 40%. The rest of that line had doubled too.
- **D4B4 passed by one place.** It has the same share at 75.1% of its places and 75% were required. The verdict does not depend on it: 15 lines were needed and 20 agree.
- **"The same" is a wide word here.** It allows 2.5 times either way. In D2C3, D3A3 and D4B4 the segments are about twice as common as in the founding culture. The [next section](#all-places-of-a-sample-move-together) says why.
- **Common places stay common.** In the 18 lines with over 200 places, the rank correlation between old and new shares is 0.67–0.81.
- **Places read by earlier tests say the same**: 94 of 100 have the same share. Two lost the segment, and both are explained [below](#the-lost-copy).

### The lost copy

| Places | Lines | Fragments with a segment on the lost copy | Predicted by two genomes | On the copy left |
| --- | ---: | ---: | ---: | ---: |
| **New**: chromosome 6, 3,004,466, in D5C3 | 1 | **0** | 31 | 50 |
| Read by earlier tests: 56 places | 7 | 1 | 566 | 1,234 |

The first row alone cannot decide. The second repeats reads that earlier tests had already counted, so it is not new evidence. Both point to one genome.

**Ordinary differences do settle there.** Where a line lost one copy, one form is left at 120 of 123 ordinary differences and at 2 of 36 segments. Those two are one place in two lines, 1,891,921 on chromosome 6. In the founding culture all 17 fragments that could be placed had its segment on the copy that both lines later lost, so it went with its copy.

## All places of a sample move together

The rules asked to report this, not to decide on it.

![Dot plot of 34 samples. In each, the middle segment lies between 0.8 and 2.7 times its share in the founding culture. Ordinary differences lie at one in every sample.](../../../../../docs/public/showcases/rotifer-dna-segments/amounts.svg)

- **One factor describes a whole sample.** It runs from 0.76 to 2.75 times the founding culture. At D4B4, generation 51, all 462 places rose. At D2C3, generation 42, all 246 did.
- **Little is left once it is taken out.** A typical place then lies 17–30% from the common factor. The chance in counting alone gives 15–23%.
- **It belongs to the sample, not to the line.** D4B4 has 2.75 at generation 51 and 1.05 at generation 87.
- **Ordinary differences stay still**, at 0.99–1.01 in all 34 samples. We added this comparison after seeing the factor.

This excludes two trivial explanations. A way of preparing DNA that favors longer pieces would move the ordinary differences too. A hidden extra copy of a place, or another piece of DNA that looks like it, would not follow the others.

**What it suggests.** Each place has its own share, and each sample has its own amount of whatever carries the segments. That is what a changing number of one kind of cell would do. Anthropic reports about twice as many segments in egg DNA as in whole animals of another strain, 23% against 9% and 26% against 12%. Our largest factors are of that size, so samples with more eggs or embryos would look like this. The archive does not say how many each sample held, and nothing here tests it.

## What this shows, and what it does not

- **It shows** that both forms stay in about the old proportion, place by place, in 20 lines that passed through single eggs again and again. An egg that inherited an ordinary difference of this kind would leave the segment in none, half or all of the molecules. Something sets the shares again.
- **Two groups of animals in each culture** would not explain it. They would have to form again, in the same mixture, after every single egg.
- **Two inherited genomes in each egg** would keep the shares too. Only the first question can exclude that. The old places speak against it and the planned test could not decide.
- **It does not show cutting**, when it would happen, or in which cells.
- **One clone, one laboratory.** The lines are separate repeats of the passage through single eggs, not separate animals of the species.
- **The founding shares are probably a little too high**, because the places were chosen in that culture. This may be why many samples lie at 0.92–0.98.

## Checks on the result

- **Separate code** ([recheck.py](recheck.py)) gives the same counts and both verdicts.
- **The common factor was computed twice**, with the Plugin's code ([beside.mjs](beside.mjs)) and without it ([figures.py](figures.py)). The two agree.
- **Same rules everywhere.** The three servers had the same Plugin and the same locked and confirmed places, by SHA-256. All 38 libraries ended without errors.

## Computing

Three rented RunPod servers without a graphics card, one with 32 processors and two with 16 ($2.94 an hour together), with [setup.sh and fetch.py](../other-lines/server/) of an earlier test and [run.sh](run.sh). Plugin 1.0.0, bundle SHA-256 1ecff2775d8e651d9fd900ce75a7145db135c337362d6ec27178d21acb4877de, in released Liatir 1.2.0.

- **Order of events, 26 December, UTC.** The rules were pushed at 05:09 (be6954e8). The first line was opened for segments at 05:10 and the decision ran at 06:33 ([log](results/run.txt)). The areas with a lost copy were computed again before it, because the records keep the rules they were made with and the minimum of lines had changed.
- **Downloads.** 350 GB in 80 files, each accepted on its published size and MD5 ([record](results/downloads.txt)).
- **Cost.** About $6, with the part of the servers' time this test used. All three were deleted after the copies were verified.
- **Records.** [results/](results/) holds the counts, the areas and the decision. The list of locked places leaves out the exact words and the markers, which the lock stage makes again.

Build this directory beside `plugin/`, `two-forms/`, `other-lines/`, `one-copy/`, `long-molecules/` and `single-animals/`, whose code it imports.
