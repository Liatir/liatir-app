# 60 · the two-form test where a single chromosome copy is left

25 December 2026 · [Study](../../../report/60.md) · [Test in other lines](../other-lines/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**Status.** The test stopped at the founding clone and is **unresolved**: 3 lines had enough confirmed loci, and 4 were needed. A [second analysis](#second-analysis-with-its-rules-fixed-before-opening-any-descendant), exploratory, has its rules fixed. No descendant has been searched for segments at these places, with the one exception named under [What was known](#what-was-known-when-the-rules-were-fixed).

## Question

Some DNA molecules of *Adineta vaga* carry a segment that others lack. In three lines both forms persisted where a line had **lost one chromosome copy and doubled the other**. Two copies were still there, so in principle each could hold one form.

Here one copy is **simply missing**. A cell then has a single copy of that stretch, and ordinary inheritance allows a single form. Do both still persist?

## Where

[Houtain et al., Table S1](https://pmc-oa-opendata.s3.amazonaws.com/PMC13564844.1/sciadv.aee0891_tables_s1_to_s3.zip) lists 17 single-copy deletions ("DEL") of at least 0.3 million letters, in nine lines. This test takes all of them. Each place decides once.

| Line | Kept as | Places that decide (chromosome: million letters) |
| --- | --- | --- |
| P250_C8_E4 | Irradiated | 6: 12.7–13 |
| P500_C18_E3 | Irradiated | 1: 7–7.4 · 4: 3–3.4 · 6: 13–14 |
| P500_C30_E3 | Irradiated | 1: 8.7–9 · 2: 7.5–8 · 3: 15–15.3 · 5: 15–15.5 |
| H5A4 | Hydrated | 3: 18.5–19.9 |
| D2C1 | Dried repeatedly | 4: 0.16–0.51 |
| H2B4 | Hydrated | 4: 0.51–1 |
| H4A4 | Hydrated | 6: 7.6–8.3 |
| H2C3 | Hydrated | 6: 3.1–4.3 |

The first five lines are new to this study. The last three were read before at other places.

**Reported apart, never deciding**
- **Same place as a deciding one:** D5B3, 3: 18.5–19.9. H2B4, 4: 0–0.51. P500_C18_E3, 6: 3.8–4.2.
- **Place examined before in another line:** H2B4, 1: 15.3–16. H2C3, 6: 2.4–3.1. D2C1, 1: 11–12. D5C3, 1: 10.4–16 at generation 45, which is not in the table. Our earlier screen found one copy missing there, and two copies again at generation 81.

The [file list](../../../datasets/60/one-copy.csv) has 16 libraries: every usable library of these lines, and the founding clone. H2B4 at generation 62 is left out because its authors excluded it for uneven coverage. The long reads and the reference are those of the [first test](../../../datasets/60/first-test.csv).

## Rules

Markers, sites, forms and the check in the founding clone are those of the [test in other lines](../other-lines/README.md#rules), unchanged. A single copy gives half the reads, and deletions are short. The limits that change are in [rules.js](src/rules.js):

| | Test in other lines | This test | Why |
| --- | --- | --- | --- |
| Window | 50,000 letters | 20,000 | Short deletions |
| Shortest lost stretch | 200,000 | 100,000 | Short deletions |
| Copy ratio | 0.8–1.25 | **0.4–0.625** | One copy instead of two |
| Usual depth of a library | Median over markers | Median over stretches | Some lines carry long duplications |
| Samples of a line | All must agree | **Added together** | Half the reads |
| Both forms seen | 3 fragments of each, 2 at each end of the segment, 2 beside a marker | 2, 1 and 1 | Half the reads |

As before, the rarer form must be at least 2% of fragments, and at least 80% of its marked fragments must sit beside markers of the kept copy.

**Which places count is decided by depth alone.** A candidate counts when at least 3 fragments of its rarer form are expected, from the total found there and the share in the long reads. A control counts from 20 fragments. What a place shows never matters. The test in other lines broke this rule for [two candidates](../other-lines/README.md#result-of-the-second-analysis-both-forms-persist-in-two-other-lines).

**Stop at the founding clone.** The Plugin opens no descendant for segments unless at least 4 lines have one confirmed candidate and two controls, and at least 10 candidates are confirmed in all.

**Result of one line.** At least 1 candidate and 2 controls must count. *Both forms persist*: at least 50% of candidates and at most 20% of controls. *Second form disappears*: at most 10% of candidates. *Controls failed*: over 20% of controls.

**Decision, deciding places only**

| Result | Condition |
| --- | --- |
| Both forms persist on a single copy | At least 4 lines and 10 candidates count, at least 75% of lines show it, and p < 0.01 in an exact test stratified by place, also without the line that has most candidates |
| Second form disappears | At least 4 lines and 10 candidates count, and at least 75% of lines show it |
| Unresolved | Anything else |

**Also reported, without deciding.** The amount of the rarer form beside markers of the kept copy, against the amount its share in the founding clone predicts. About the same amount is expected if the kept copy alone gives rise to both forms. It means something only where both forms persist: if one form took over at each place, the totals could still agree.

**What a result can mean.** Persistence would show that one chromosome copy is enough to give both forms, in lines and places named in advance. The two forms would then not be two inherited versions of that place. It would not show cutting, its timing or the cells involved. An extra copy elsewhere in the genome stays a possible explanation at single places. All lines descend from one clone, and candidates come from one long-read culture.

## What was known when the rules were fixed

- **The results of the earlier tests**, including the usual depth of the founding clone and of five of these libraries. That is why the detection limits are lower.
- **One place was used to try the method.** D5C3 at generation 45, chromosome 1, was scored with these rules outside Liatir, on loci from the earlier records. One copy was missing over 4.24 million letters, with a copy ratio of 0.46. Both forms persisted at 4 of 4 candidates and 1 of 65 controls. The place is reported apart and is not evidence of this test.
- **Two deciding places were named in the test in other lines, for five other lines.** They are H2C3 on chromosome 6 and D2C1 on chromosome 4. None of the five passed its marker check, so no segment was searched there.
- **The likely failure is too few places.** From the density seen before, about 23 deciding candidates are expected and perhaps 17 deep enough.

## Checks before new data

- **Decision rules.** [check.mjs](check.mjs) tests every verdict and the finding of missing copies on invented counts. It includes a loss with the other copy doubled, a result carried by one line alone, a rarer form sitting on the lost copy, and places too shallow to count.
- **Place and file lists.** The places match Table S1. The files, sizes, pair counts and MD5 values match the European Nucleotide Archive.
- **Artificial reads.** The [first test's artificial data](../two-forms/fixture.mjs), with one copy missing over 1.5 million letters, ran through every stage in released Liatir 1.2.0. Two libraries of ordinary depth were added together. The copy ratio came out at 0.49 to 0.51. With both forms kept, 7 of 7 candidates and 0 of 7 controls persisted. With one form removed, 0 of 7 and 0 of 7 did. Seven of nine planted candidates in that stretch were found. A separate program, [recheck.py](recheck.py), gives the same calls.
- **Shared code.** The stages now live in [stages.js](../other-lines/src/stages.js), used by both tests. On the records of the test in other lines they give the same 24 places, the same founding clone check and the same calls at all 234 loci. Its original code is at commit dfc85ef8.

## Result: stopped at the founding clone, unresolved

The markers and the founding clone were read on 25 December. The Plugin then refused to open the descendants.

| Line | Lost stretch found | Confirmed candidates | Confirmed controls | Enough for the stop rule |
| --- | ---: | ---: | ---: | --- |
| H2C3 | 1.08 Mb | 11 | 7 | Yes |
| P500_C18_E3 | 0.78 Mb in 3 places | 4 | 11 | Yes |
| D2C1 | 0.18 Mb | 1 | 3 | Yes |
| H4A4 | 0.26 Mb | 4 | 1 | No, one control short |
| P500_C30_E3 | 0.14 Mb | 0 | 1 | No |
| P250_C8_E4, H2B4, H5A4 | None with one copy | – | – | No |

Twenty candidates and 23 controls were confirmed at the deciding places. The limit that failed is the number of lines. At 6 of the 13 places our limits do not find one missing copy: both copies are still there, or the depth does not fit a single one.

**The design was too hopeful.** Depth alone says that the test would have stayed unresolved without the stop. In H4A4 only the shallowest library, at 26 fragments, passes the limits, and D2C1 is expected to give 1.9 fragments of the rarer form where 3 are needed. Only H2C3 and P500_C18_E3 are deep enough.

## Second analysis, with its rules fixed before opening any descendant

This is a new, exploratory analysis. Its rules were written after seeing which places lost a copy, how many loci the founding clone confirms and how deep each library is. No descendant library has been searched for segments. Three limits change, in [rules.js](src/rules.js):

| | Test above | Second analysis |
| --- | --- | --- |
| Lines that must count | 4 | 2 |
| Share of them that must agree | 75% | 100% |
| Candidates that must count | 10 | 6 |

Everything else stays: the places, the sites, the confirmed loci, how a form is seen, which loci count, the result of one line, p < 0.01 with and without the line that has most candidates, and the groups reported apart.

**What is expected from depth.** Two lines should count: P500_C18_E3 with 4 candidates and 11 controls, and H2C3 with about 6 and 7. If either falls short, the analysis is unresolved. There will be no third set of rules on these data.

**What a result can mean.** It would hold for two lines, one library each. It cannot say how common the pattern is. The test above stays unresolved whatever happens here.

## Computing

One rented server without a graphics card, at most $5 for the whole test, approved by the owner on 25 December. The [server scripts](../other-lines/server/) are those of the test in other lines, with this Plugin's name. Version 1.0.0 of the Plugin (bundle SHA-256 2bed17857f4b62f469735fe108da7b7ab823883fcb55083e4716469a103cbeec) ran every stage up to the stop. Version 1.1.0 (493a4c1044a9652ce37bccbce29386579b996312e109673cb40226facbee515e) adds only the second analysis (`followUp=true`), which repeats `confirm`, `count` and `decide`. Build this directory beside `plugin/`, `two-forms/` and `other-lines/`, whose code it imports.
