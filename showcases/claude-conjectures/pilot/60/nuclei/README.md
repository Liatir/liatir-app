# 60 · do the rare segments sit in the same few nuclei?

26 December 2026 · [Study](../../../report/60.md) · [Last tests: single animals](../single-animals/README.md) and [single eggs](../single-eggs/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status. Unresolved by the published rules, with a strong count.** Two rare segments on different chromosomes met **15 times, where chance gives 0.7**. The rules also asked that at least 10 meetings be predicted if one group of nuclei held all segments, and this library predicts **9.5**. So the verdict is *unresolved: too few contacts*, and it stays that way. Ordinary insertions met 19 times, and 19.9 were expected. No other public library of this kind exists for these animals.

## Question

In *Adineta vaga*, about 5–7% of the DNA molecules carry segments that the others lack. No test so far says how these molecules are spread over the cells:

- **One group.** A few nuclei hold the whole genome, with all of its segments, and all the others have lost them. That is what a removal of DNA from most cells would leave.
- **No group.** Each segment is kept or lost on its own, and every nucleus holds a different few.

Counting molecules cannot tell the two apart. **Contacts inside nuclei can.** Two segments on different chromosomes can only touch in a nucleus that holds both.

## Data

One public library of the founding clone records which stretches of DNA lay side by side in a nucleus (Hi-C, SRR13348925): 55,462,178 pairs of short reads. Each pair joins two pieces of DNA that touched. The segments come from the accurate long reads of the founding culture. [File list](../../../datasets/60/nuclei.csv).

Anthropic asked this question in wild samples of moss animals and found 79 pairs where chance gave 11. It lists this library among its inputs and gives no result for it. It also says that one library failed a planned test, without naming it.

## Rules

They are in [rules.js](src/rules.js).

1. **Segments.** Extra pieces of 100–10,000 letters in the long reads, on 2–20% of the molecules at their place, with at least 40 molecules there. A hidden extra copy of the place in every nucleus would give a third or more. Molecules with and without the segment must reach equally far beside it. The list is longer than in earlier tests, because this one needs neither the two junctions nor the two chromosome copies in short reads.
2. **Ordinary insertions**, found in the same way on 35–65% of the molecules. They sit on one of the two chromosome copies in **every** nucleus, so they must meet as often as chance says. They check the method.
3. **Words.** Every piece is recognized by words of 25 letters. A word serves only if it names one place: it is not in the published genome, not in another piece, and at most one long molecule holds it anywhere else. Two segments that share a word of 17 letters are never compared, because one wrong letter could turn one into the other.
4. **Contacts.** Two reads of a pair, or two parts of one read, that lie on **different chromosomes**. Pairs that start and end at the same letters are copies and count once.
5. **Meetings.** A pair of segments meets when at least one contact joins them. It counts once, however many contacts it has.
6. **Chance.** The genome is cut into bins of 100,000 letters. At a contact between two bins, each end falls in a segment as often as it does in all other contacts of its bin. Whether two regions of the genome touch often or seldom is therefore already in the expectation.
7. **Second homes.** Some pieces touch one single region of another chromosome far more often than their place does (chance below one in a million). They also lie there, and the contact says nothing about nuclei. Such contacts are ignored, and a piece that has more than a fifth of them is left out.
8. **All in one group.** If the same nuclei hold all segments, they meet more often by one over the share of nuclei. That share comes from this library alone: how often the letters of segments are read, against those of ordinary insertions. *Amount* is where the count lies between chance (0) and one group (1).

**Decision**

| Result | Condition |
| --- | --- |
| **The same few nuclei** | p < 0.001 against chance, amount at least 0.5, and its lower 95% limit at least 0.25 |
| **In part** | p < 0.001, with a smaller amount |
| **Not shared** | The upper 95% limit of the amount is at most 0.25 |
| **Unresolved** | Anything else. Also when fewer than 10 meetings are predicted for one group or for the ordinary insertions, or when ordinary insertions clearly meet less than 0.67 or more than 1.5 times as often as expected |

**Reported beside the result, not decided:** segments against ordinary insertions, which should show no excess, contacts on one chromosome at least a million letters apart, and common against rare segments.

**No second set of rules on this library.**

## What a result can mean

- **The same few nuclei** would mean that a cell keeps all segments or none. That fits one removal event for the whole genome, with a few cells spared. It would not say which cells, or show the removal itself.
- **Not shared** would speak against that picture: each segment would come and go on its own.
- **DNA of different nuclei can also be joined by accident** while the library is made. Such contacts follow chance, so they lower the amount and never raise it. An amount below 1 is expected even if all segments sit in one group.
- **DNA of one kind can also gather in one corner of a nucleus.** That would raise the meetings even if every nucleus were alike. It usually raises them by a small factor, not by the ten or more that one group of few nuclei predicts. A small excess would therefore not settle the question.
- The library comes from many animals of one clone. A group of nuclei could be some cells of every animal or all cells of some animals. The [test on single animals](../single-animals/README.md) speaks against the second.

## Checks before the data

- **Rules and counting.** [check.mjs](check.mjs) tests every verdict and the search for words on invented data.
- **Artificial nuclei.** [fixture.mjs](fixture.mjs) builds a small genome with 99 segments, 60 ordinary insertions and 12 traps, and three libraries of 4 million pairs. A tenth of the nuclei holds a segment. In released Liatir 1.2.0 the list held 80 of the 99 segments, all 60 ordinary insertions, and no mobile element or repeat. Most of the missing segments lie on one chromosome copy only, too rare for the list. The six pieces that look alike were never compared with each other. All three libraries were called right:

| Artificial library | Meetings | By chance | If in one group | Ordinary insertions, met and expected | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| All segments in the same nuclei | 50 | 4.6 | 49.4 | 13 of 13.8 | The same few nuclei |
| Each segment on its own | 3 | 4.3 | 47.2 | 14 of 13.4 | Not shared |
| Half of the segments together | 17 | 4.4 | 49.0 | 8 of 14.2 | In part |

- **Separate code.** [recheck.py](recheck.py) places whole reads with another program (BWA) and measures chance by shuffling 10,000 times. It gives 50 meetings against 4.5 by chance in the first library, and 17 against 4.4 in the third.

## Trial, without the segments

The Plugin first read the library with the words of the rare segments **left out of its table**, so it could not see them. The list held 1,064 segments (627,457 letters, typically on 6.6% of the molecules) and 1,045 ordinary insertions.

| Pairs of reads | |
| --- | ---: |
| In the library | 55,462,178 |
| Placed | 51,762,230 |
| Copies of a pair already seen | 8,594,569 |
| Contacts on one chromosome, at least a million letters apart | 4,016,577 |
| **Contacts between different chromosomes** | **4,905,419** |

- **Power.** If all segments sit in one group of nuclei, about 19 meetings are expected. By chance, 1.4. Both are estimates from ordinary insertions, before second homes among the segments are left out. A clear yes is within reach. A clear no needs at most one meeting, so *unresolved* is likelier than *not shared* if the segments are independent.
- **One rule was added here.** At first the ordinary insertions met 22 times, where 37.9 were expected. The reason was second homes: at 152 of 1,045 insertions more than a fifth of the contacts with other chromosomes went to a single region. That inflated what was expected. With rule 7 they meet **19 times, and 19.9 are expected**. The rule was chosen on ordinary insertions only.
- **The archive counts 55,464,776 records.** The 2,598 that are not pairs are long single sequences in a third file, which holds no contacts.

## Result

**Unresolved: too few contacts.** The library was read for the rare segments once, after the rules were public.

| Meetings between different chromosomes | Found | By chance | Times chance (95% limits) |
| --- | ---: | ---: | ---: |
| **Two rare segments** | **15** | **0.7** | **21 (12–35)** |
| A rare segment and an ordinary insertion | 14 | 6.9 | 2.0 (1.1–3.4) |
| Two ordinary insertions | 19 | 19.9 | 0.96 (0.58–1.5) |

![The rare segments met 21 times as often as chance. One group of nuclei predicts 13 times. Ordinary insertions met as often as chance.](results/decide.svg)

- **Why it is unresolved.** In this library a segment is held by about 7.4% of the nuclei. If the same nuclei held all of them, 9.5 meetings would be expected, just under the 10 that the rules require. The trial had foreseen 19. The difference comes from rule 7, which left out 15 segments with a second home and lowered chance from 1.3 to 0.7.
- **What the count says apart from that limit.** Independent segments would reach 15 meetings with a probability of 2 × 10⁻¹⁵. The amount is 1.6, with 95% limits of 0.9 and 2.7, so the count agrees with one group of nuclei and not with segments that come and go on their own. We wrote the limit before seeing the count and do not change it after.
- **Segments met ordinary insertions twice as often as expected** (p = 0.011). The rules said there should be no excess, and we cannot explain this one. If chance were also twice as high between two segments, 1.4 meetings would be expected instead of 15.

**Reported beside the result**

| Part | Found | By chance | p |
| --- | ---: | ---: | ---: |
| Two segments of the rarer half (under 6.6% of the molecules) | 2 | 0.2 | 0.01 |
| A rarer and a commoner one | 8 | 0.4 | 4 × 10⁻⁹ |
| Two of the commoner half | 5 | 0.2 | 1 × 10⁻⁶ |
| Two segments under 1,000 letters | 8 | 0.1 | 3 × 10⁻¹² |
| Without the segments that met twice | 13 | 0.7 | 1 × 10⁻¹² |
| All segments, before second homes are taken out | 16 | 1.3 | 1 × 10⁻¹² |
| Same chromosome, at least a million letters apart: two segments | 3 | 0.8 | 0.04 |
| The same: a segment and an ordinary insertion | 2 | 6.0 | 0.98 |
| The same: two ordinary insertions | 21 | 21.0 | 0.53 |

The excess is there in the rarer and in the commoner half, and among short segments alone.

## Checks on the result

- **The 15 meetings are 15 separate contacts**, between 29 different segments on all six chromosomes. No segment is in more than two. If one of them really lay near the other in the genome, many of its contacts would go there. At most two do, within half a million letters.
- **Separate code** ([recheck.py](recheck.py)) finds the same direction and a smaller excess: 20 meetings of two segments against 3.6 by chance, reached in none of 10,000 shuffles. It places whole reads instead of words that name one place, so it also counts reads that may belong elsewhere. Its controls lie a little above chance as well: 40 against 30.0 for a segment and an ordinary insertion (reached in 4.5% of the shuffles), and 77 against 61.9 for two ordinary ones (3.5%).
- **The run is the same as the trial** in the number of pairs, and within 0.1% in every other total.
- **Running the decision again** gives the same record.

## What this shows, and what it does not

- **It points to a few nuclei that keep many segments at once.** It does not settle it, by our own rule.
- **Segments could also gather in one corner of every nucleus.** Contacts alone cannot exclude it. It would have to bring them together about twenty times more often than the places where they lie.
- **It does not say which nuclei**, whether they belong to eggs, or whether the others cut the segments out.
- **It cannot be repeated on public data.** On 26 December the European archive held no other library of contacts of a bdelloid rotifer. Anthropic's 79 pairs against 11, in wild samples, are the only similar measurement we know of. A second library of the clone, read more deeply, should decide.

## Computing

One rented RunPod server without a graphics card (16 processors, 64 GB, $0.736 an hour), shared with the [test on other species](../species/README.md), and a small one ($0.184 an hour) for the last table. Released Liatir 1.2.0.

- **Order of events, 26 December, UTC.** The rules were pushed at 15:36:13 (b3bfd515). The segments were first looked up at 15:36:14 and the decision ran at 15:58 ([log](results/run.txt)).
- **Bundles.** Plugin 1.0.0, SHA-256 8b860ac51c5ca4e913f34e91368f0623de1cf99547e98137d5b1cba3447bfbfe, read the library and decided. The `pairs` stage was added after the result, to repeat the side numbers inside Liatir, in bundle e165ca60ef4da5715af8fb68453cb6f4c8e31bad3e1b105f7dcdb608e3cba9c5.
- **Cost.** About $1.60 for this test and the one on other species together. The servers were deleted after the copies were verified.

## Files

[run.sh](run.sh) runs the stages of the [Plugin](src/index.js) in the released Liatir app. The Plugin also draws the figure. The records are in [results/](results/).
