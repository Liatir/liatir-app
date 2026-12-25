# 60 · the two-form test in other lines

24–25 December 2026 · [Study](../../../report/60.md) · [First two-form test](../two-forms/README.md) · [Public report](https://liatir.com/showcases/rotifer-dna-segments)

**In short**
- **The test as first written ended unresolved.** Only two lines offered enough places to measure, and it asked for four.
- **A second, exploratory analysis was positive in both of those lines.** Its rules were fixed before opening their data. DNA molecules with and without a segment both persist at **23 of 23 candidate loci deep enough to measure and 1 of 59 ordinary controls**. The count was first published as 25 of 25 ([correction](#correction-of-the-count)). [Result](#result-of-the-second-analysis-both-forms-persist-in-two-other-lines).
- The same thing had been seen in one line, D5C3. It now holds in three.

## Question

In one stretch of line D5C3, DNA molecules with and without a segment both persisted after one chromosome copy was lost. That stretch had been chosen after seeing earlier results. Does the same happen in **other lines, at other places**, named here in advance?

Ordinary inheritance predicts that only one form remains wherever a line has lost one of its two copies.

## Where

[Houtain et al., Table S1](https://pmc-oa-opendata.s3.amazonaws.com/PMC13564844.1/sciadv.aee0891_tables_s1_to_s3.zip) lists large events in 22 lines kept for up to 133 generations. This test takes **every** event of the long-term lines marked LOH (one copy lost, the other doubled) and at least 0.3 million letters long. The list is in [inputs.js](src/inputs.js).

| Group | Events | Role |
| --- | --- | --- |
| Primary | 17 events in 10 lines other than D5C3, outside the stretch already examined | The only group that decides |
| Same line | 3 other events of D5C3 | Reported apart |
| Same stretch | 3 events of other lines inside the stretch already examined | Reported apart |
| Repeat | D5C3, chromosome 6, 1–3 Mb | Must give the known answer again |

The [file list](../../../datasets/60/other-lines.csv) has 18 libraries, one per sample. Where a sample has two, the NovaSeq one is used. H2B4 at generation 62 is left out because its authors excluded it for uneven coverage. Six of the primary lines were sampled at two times, and all usable samples of a line must agree.

## Rules

Finding sites, recognizing the two forms and calling persistence use the [limits of the first test](../two-forms/src/rules.js), unchanged. New limits are in [rules.js](src/rules.js). Changing any of them is a new analysis.

1. **Markers.** Single-letter differences between the two chromosome copies are read from the long reads, one at most every 250 letters. Each is recognized in the short reads by an exact 25-letter word. The first test took its markers from alignments of four libraries. Words avoid about 470 billion letters of alignment here.
2. **Lost stretches, from markers alone.** Each event is checked in 50,000-letter windows. A window is lost when at most 10% of the markers that were double in the founding clone are still double. An event needs 200,000 lost letters and a normal copy number (0.8–1.25). A library without the loss is not used for that event.
3. **Sites.** As in the first test, inside lost windows and at least 5,000 letters from their edges. Candidates have both forms on the copy the line kept. Ordinary controls have one form on each copy.
4. **Founding clone.** Both forms must be there. The Plugin stops unless at least 4 primary lines have 3 candidate and 3 control loci. It opens no other library for segments before that.
5. **Persistence.** As in the first test, in every usable library of the line.

**Result of one line.** At least 3 measurable candidates and 3 controls are needed. *Both forms persist*: at least 50% of candidates and at most 20% of controls. *Second form disappears*: at most 10% of candidates. *Controls failed*: over 20% of controls.

**Decision, primary lines only**

| Result | Condition |
| --- | --- |
| Both forms persist in other lines | At least 4 measurable lines, at least 75% of them show it, and p < 0.01 in an exact test stratified by event |
| Second form disappears | At least 4 measurable lines, and at least 75% of them show it |
| Unresolved | Anything else |

**What a result can mean.** Persistence in most lines would show that simple two-copy inheritance fails for these segments as a rule, not in one place. It would not show cutting, its timing or the cells involved. All lines descend from one clone, and candidate sites come from one long-read culture, so this is one strain of one species. Anthropic counted reads in 16 such regions, which are not named and probably overlap these. Its test asked a different question of them and was inconclusive.

## Result of this test: unresolved, stopped at the founding clone

On 25 December 2026 rule 4 ended the test. **Two primary lines had enough confirmed loci, H4A4 and D2B3. Four were needed.** No descendant library of these lines had been searched for segments.

- **The losses are real but shorter than the table suggests.** Across each one, the share of markers still double falls from about 100% to 0%. Of the 17 primary events, 9 never reach 200,000 lost letters in any library. The other 8, in 6 lines, hold 27 candidate loci, and 26 of them were confirmed in the founding clone. 22 of those are in H4A4 and D2B3.
- **The method gave the known answer up to this point.** In the repeat stretch it found and confirmed the 13 candidates of the first test and 28 controls. One control locus is represented by another position.

## Second analysis, with its rules fixed before opening any descendant

This is a new, exploratory analysis. Its rules were written after seeing how many loci each line offers, and before any descendant library was searched for segments. One limit changes, in [rules.js](src/rules.js):

| | Test above | Second analysis |
| --- | --- | --- |
| Measurable primary lines needed | 4 | 2 |
| Share of them that must agree | 75% | 100% |

Everything else stays: the sites, the confirmed loci, the persistence rule, the result of one line, p < 0.01 over all primary events, and the groups reported apart. If the repeat stretch does not give *both forms persist* again, the analysis is invalid.

A positive result would mean that the pattern also holds in two other lines, each read in one sample. It could not say how common it is among lines. The test above stays unresolved whatever happens here.

## Result of the second analysis: both forms persist in two other lines

| Group | Line and place | Candidates with both forms | Controls with both forms | Result of the line |
| --- | --- | ---: | ---: | --- |
| **Primary** | D2B3, chromosome 1 | **12 of 12** | 1 of 25 | Both forms persist |
| **Primary** | H4A4, chromosome 3 | **10 of 10** | 0 of 11 | Both forms persist |
| Primary | H4C2 | 1 of 1 | 0 of 10 | Too few loci to judge a line |
| Primary | H2B4, H2C3 and H5A2 | none deep enough | 0 of 13 | Too few loci to judge a line |
| **All primary** | 6 lines | **23 of 23** | **1 of 59** | p = 4 × 10⁻¹⁵ |
| Same stretch | D2B3, chromosome 6 | 11 of 11 | 1 of 26 | Reported apart |
| Same line | D5C3, chromosome 1 | 3 of 3 | 1 of 67 | Reported apart |
| Repeat | D5C3, chromosome 6 | 11 of 11 | 1 of 28 | The known answer, again |

Every locus is in [decide-follow-up.tsv](results/decide-follow-up.tsv).

### Correction of the count

The Plugin reported 25 of 25 (p = 1.5 × 10⁻¹⁶), and this page repeated it for some hours on 25 December. Its rule for shallow loci was uneven. A candidate with too few reads was left out when its second form was not seen, but counted when it was. That favors a positive result.

The table above counts by depth alone: a candidate counts when at least 6 fragments of its rarer form are expected in every sample used, whatever it shows. This leaves out two primary candidates that showed both forms, in H2B4 and H5A2, and one in H5A2 that did not. It also leaves out one in D5C3 on chromosome 1 and two in the repeat. **The verdict does not change**, because every candidate of the two deciding lines is deep enough. The records in [results/](results/) keep the Plugin's own calls, and [figures.py](figures.py) prints both counts.

**Why ordinary inheritance does not explain it.** Where a line has lost one chromosome copy, every difference between the two copies should be gone. The controls show that it is: at the 144 distinct loci where one form vanished, the form of the lost copy appears in 1 fragment across all libraries, against 44,335 of the other. The candidates sit between those controls and kept both forms every time. Something must keep or remake the two forms within each line.

**Checks on the result**
- **Separate code gives the same verdict.** [recheck.py](recheck.py) recomputes it from the saved counts, with the same call at every locus.
- **The repeat is exact.** Of the 41 loci of the first test, 40 were found again with other markers on another machine. All 80 of their counts are identical.
- **The segment is a stable minority.** In D2B3 and H4A4 a median of 7% of molecules carry it, against 7–9% in the founding clone. A fixed extra copy elsewhere in the genome would give a third or more. Two of the 23 loci do have such high shares, so an extra copy stays possible there.
- **The rarer form doubled with the chromosome copy.** This was noticed afterwards, with no rule in advance. The kept copy is present twice after the loss. If it gives rise to both forms, their proportion beside its markers stays the same. If the rarer form sat elsewhere in the genome in a fixed amount, its proportion would nearly halve. The primary loci show 625 such fragments. The first idea predicts 656 and the second 367. The two D5C3 stretches and D2B3 on chromosome 6 agree with the first.
- **Both forms sit on the copy that was kept.** Beside its markers there are 818 fragments with the segment and 3,054 without in D2B3, and 425 and 2,740 in H4A4. Beside markers of the lost copy there are 22 and 0, and 0 and 0. The 22 come from three loci.
- **The exceptions are few.** Three of 147 distinct controls kept both forms. At one of them, seen in D5C3 and D2B3, the vanished form still sits beside markers of the lost copy, which suggests another copy of that sequence in the genome. The other two are unexplained.
- **Three more controls show one end of the vanished segment, never the other.** They are at 1,513,098 on chromosome 1 (D2B3), 12,379,440 on chromosome 1 (D5C3) and 2,018,082 on chromosome 6 (D2B3 and D5C3), with 37 to 301 fragments per sample. The rules ask for both ends, so they count as one form. The likely reason, not checked, is that the words of that end also occur elsewhere in the genome. If they counted as persisting, the controls would be 2 of 59 in the primary group and 6 of 147 overall. The figures above count a segment by whichever end has fewer fragments.

**What this does not show**
- **It is exploratory.** The rules were written after the first test stopped, knowing how many loci each line offered but not what they would show.
- **Two lines, one sample each.** All lines come from one clone and one laboratory, and the candidates from one long-read culture. D2B3 lost this part of chromosome 1 at generation 50 but not at 84, so its two samples are different branches. Its authors also report regions where they disagree.
- **Loci in one stretch share one history.** The p value describes the contrast between candidates and controls, not the number of independent events.
- **Nothing here shows cutting**, when it happens, or in which cells. Removal of the segment from some cells of each animal would fit. So would repeated insertion at the same places, a less simple explanation.

- **Two forms alone do not prove removal.** [Anthropic](https://conjectures.claude.com/genome-gazing/60) reports that water fleas, its comparison animals, also kept two forms.

**Next.** Two questions, neither started.
- **Does it hold where one copy is simply missing?** [Table S1](https://pmc-oa-opendata.s3.amazonaws.com/PMC13564844.1/sciadv.aee0891_tables_s1_to_s3.zip) lists 17 single-copy deletions of at least 0.3 million letters, 12.55 million in all, in nine lines. Six of these lines were not used here: P250_C8, P500_C18, P500_C30, H5A4, D2C1 and D5B3. No line has been searched for segments at its own deletion. Some of these places were already examined in other lines, on chromosomes 1 and 6, so new rules must say how they count. H5A4 and D5B3 lack the same stretch, so they are not two separate places. This can be tested with rules fixed in advance.
- **Do egg cells keep the segment while body cells lose it?** Public reads of egg DNA exist ([PRJNA558051](https://www.ebi.ac.uk/ena/browser/view/PRJNA558051), line L1, one library). An earlier version of this page said that such reads were not available. Anthropic already compared 10 of its 15 runs with whole animals and found the segments in 23% and 26% of egg reads against 9% and 12%. It notes that this could reflect sample variation. Settling it needs more than one egg library.

## Checks before new data

- **Decision rules.** [check.mjs](check.mjs) tests the exact p value, every verdict and the finding of lost stretches on invented counts. It includes a deletion mistaken for a loss, two samples that kept different copies, and a library too shallow to call a form absent.
- **Region list.** It matches Table S1 on all 24 events. Chromosome names follow the assembly report, where chromosome 1 is CP075493.1 and chromosome 3 is CP075492.1.
- **Artificial reads.** The [first test's artificial data](../two-forms/fixture.mjs) ran through every stage in released Liatir 1.2.0. With both forms kept, 9 of 9 candidates and 0 of 10 controls persisted. With one form removed, 0 of 9 and 0 of 10 did.
- **Real reads with a known answer.** The new markers were tried on D5C3, chromosome 6, 1–3 Mb, outside Liatir. They recovered all 20 candidate sites and 121 of 123 sites overall, with no extra site. H3C4 at generation 68 stood in for the founding clone, which was not at hand. It confirmed 12 of 13 candidate loci. All 12 persisted, against the same 1 of 28 controls as before.
- **Shared code.** Some functions of the first test were opened to other regions. On its real data they still give the recorded sites, and the recorded counts of H3C4 at generation 68, without a difference.

## Computing

Everything ran in released Liatir 1.2.0 on one rented RunPod server (16 processors, 64 GB) with the [server scripts](server/). No 32-processor server was free. Version 1.0.0 of the Plugin (bundle SHA-256 2fb53871ea0b911f8fbc498915e27f1cca4616eb6e7876181403643fa8088f8a) ran every stage up to the stop. Version 1.1.0 (dd81743366edd6453639d91068f39eee1566af3676fc2626d602f29fa6e26d09) adds only the second analysis, and ran it from the founding clone's counts on.

- **Order of events.** The first test stopped at 04:48 UTC on 25 December ([log](results/run-first.txt)). The new rules were committed at 04:50 (8bebb115), and the first descendant library was opened after 04:52 ([log](results/run-second.txt)).
- **Downloads.** 250 GB in 40 files, each accepted on its published size and MD5 ([record](results/downloads.txt)). The EBI server had again written error messages into the data, at five places in three files. Those ranges were fetched again before any file was read.
- **Memory.** Node gives a Plugin 4 GB by default. The largest stretch needed more, so the marker stage failed once and ran again with a higher limit.
- **Time.** Long reads 26 minutes, markers 2, all 19 libraries screened in 15, sites 4, founding clone 8, ten descendants 7.
- **Cost.** About $2.15, including empty disks kept while looking for a server. The server and disk were deleted on 25 December after the copies were verified.

Side figures come from [figures.py](figures.py) and the public chart from [plot.py](plot.py), both run outside Liatir on its saved outputs. The full stage records are in [results/](results/).

Build this directory beside `plugin/` and `two-forms/`, whose code it imports. Stages, in order: `long`, `markers`, `screen` for each library, `regions`, `sites`, `count` with `label=ancestor`, `confirm`, `count` for each other library, `decide`. The second analysis repeats `confirm`, `count` and `decide` with `followUp=true`.
