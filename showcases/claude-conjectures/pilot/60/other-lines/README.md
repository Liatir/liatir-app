# 60 · the two-form test in other lines

24 December 2026 · Rules fixed before any of these lines was downloaded · [Study](../../../report/60.md) · [First two-form test, positive and exploratory](../two-forms/README.md)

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

## Checks before new data

- **Decision rules.** [check.mjs](check.mjs) tests the exact p value, every verdict and the finding of lost stretches on invented counts. It includes a deletion mistaken for a loss, two samples that kept different copies, and a library too shallow to call a form absent.
- **Region list.** It matches Table S1 on all 24 events. Chromosome names follow the assembly report, where chromosome 1 is CP075493.1 and chromosome 3 is CP075492.1.
- **Artificial reads.** The [first test's artificial data](../two-forms/fixture.mjs) ran through every stage in released Liatir 1.2.0. With both forms kept, 9 of 9 candidates and 0 of 10 controls persisted. With one form removed, 0 of 9 and 0 of 10 did.
- **Real reads with a known answer.** The new markers were tried on D5C3, chromosome 6, 1–3 Mb, outside Liatir. They recovered all 20 candidate sites and 121 of 123 sites overall, with no extra site. H3C4 at generation 68 stood in for the founding clone, which was not at hand. It confirmed 12 of 13 candidate loci. All 12 persisted, against the same 1 of 28 controls as before.
- **Shared code.** Some functions of the first test were opened to other regions. On its real data they still give the recorded sites, and the recorded counts of H3C4 at generation 68, without a difference.

## Computing

Everything will run in released Liatir 1.2.0 on one rented server (16 processors, 64 GB; no 32-processor server was free) with the [server scripts](server/). There are 250 GB of downloads. Every file is accepted only on its published size and MD5.

Build this directory beside `plugin/` and `two-forms/`, whose code it imports. Stages, in order: `long`, `markers`, `screen` for each library, `regions`, `sites`, `count` with `label=ancestor`, `confirm`, `count` for each other library, `decide`.
