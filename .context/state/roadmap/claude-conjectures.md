# Claude Conjectures research roadmap

**Living research report · 23 December 2026** · Worktree `liatir-conjectures` · Branch `research/claude-conjectures` · Recorded base `e8cb1d0268d9b9fbe6b42618fca93c2e833f4907`

[Decisions and evidence standards](../../decisions/conjecture-evidence.md) · [#60 experiment](../../../showcases/claude-conjectures/report/60.md) · [Candidate history](#candidate-history) · [Detailed record to 22 December](../../history/claude-conjectures-2026-12-22/README.md) · [Scientific Showcase](../../../showcases/claude-conjectures/README.md) · [Original review](../../history/claude-conjectures-2026-12-19/README.md)

## Resume here

**In plain words.** No conjecture has been confirmed or refuted by this project yet. One test is active, #60, with a first result due **12 January 2027**. It is now paused.

Step 1 ended on 23 December and failed under its own rule:

- The published loss on chromosome 6 is clearly there in line D5C3, from 1 to 3 million letters.
- Its edge falls where the paper puts it.
- The rule also required the loss to reach the very end of the chromosome. In the first million letters it is only partial.

**Waiting for the owner:** stop #60, or continue with a declared change that keeps only the cleanly lost stretch. Nothing has been spent.

**The #60 question.** *Adineta vaga* is a microscopic freshwater animal, a rotifer. Anthropic's conjecture says some of its DNA molecules carry a piece that other molecules lack, as if the piece were cut out. The usual explanation is simpler: the animal has two copies of each chromosome, and the two copies can differ. In one region of chromosome 6, line D5C3 lost the differences between its two copies. If both forms of a piece still appear there at generations 45 and 81, the simple explanation fails in that region. Line H3C4 and the initial clone serve as comparisons. The [plan](../../../showcases/claude-conjectures/report/60.md) fixes four dated steps and their stop rules.

**Step 1, due 25 December, failed on 23 December under its fixed rule** ([result](../../../showcases/claude-conjectures/pilot/60/README.md#result-23-december-failed-under-the-fixed-rule)). Download the reference genome and the four descendant libraries. These are 30.93 GB of free public data out of 84.59 GB for all [six selected runs](../../../showcases/claude-conjectures/datasets/60/first-test.csv). Align them in Liatir and recover the published chromosome 6 pattern with the [step 1 Plugin](../../../showcases/claude-conjectures/pilot/60/README.md). Its pass and stop rules were fixed before any read was mapped.

The alignments are slow because of where the files live, not because of the computer. Liatir runs in WSL2, and the files sit on drive E:, which WSL2 reaches through its slow link to Windows drives. Measured on 23 December while H3C4-133 was mapping: bwa was given 6 threads but used about 1 core on average, and one of its threads was waiting on that link. The wait includes the spinning disk behind it, and the measurement cannot separate the two. The obvious fix, moving the work onto WSL2's own Linux disk, does not fit:

- Linux reports 652 GB free, but its disk is a file on C:, where only about 95 GB remain.
- That file is already 312 GB, holds other projects, and does not shrink when files are deleted.
- E: is a 2 TB spinning disk with about 1.2 TB free.

Plan for step 2, if it goes ahead:

- Give the work its own virtual disk stored on E:, attached to Linux. This needs the owner's administrator approval once.
- Before relying on it, time a short test against the current setup.
- Rent a server only if it is still too slow, and give the owner the price first.

**Evidence at selection.** Reconciled all 39 run and sample assignments, 12 file headers and 45 public document fingerprints against [Table S1 and ENA](../../../showcases/claude-conjectures/validation/60/sources.csv). A deliberately swapped file checksum failed the comparison. The [paired alignment template](../../../showcases/claude-conjectures/pilot/60/paired-alignment.json) was checked against the Liatir registry without executing it.

**#304 closed on 22 December.** It asked whether changes made to RNA can enter inherited DNA. Our work bounded one explanation for the gap between two public analyses and found errors in our own detection methods. Explaining that gap needs the lists of individual cases behind both analyses. A [final public search](../../../showcases/claude-conjectures/validation/304-sources/README.md#closure-on-22-december) found neither, and the owner will not request them. Stop all #304 work. The evidence is kept in the [detailed record](../../history/claude-conjectures-2026-12-22/README.md#evidence-for-304).

## Owner priorities and working rules

- Scientific value and a credible original publication come before cost. External spending is possible if justified. No paid action or spending limit has been agreed. External compute spent so far is €0.
- Prefer a decisive test on raw sequencing data with a useful result within three weeks. Competition alone does not disqualify an idea. Liatir's advantage is depth on raw data, not speed.
- Do not contact researchers or data holders. Choose questions that public data alone can decide.
- All scientific processing runs inside Liatir, including study-specific .lia Plugins. Shared cases are useful for validation. State separately when an observation comes from a genuinely new event or family.
- Keep this page short. **Resume here** is the owner's status: plain words, every technical term explained. Evidence goes in the Showcase. A closed stage moves to a dated history file.
- Spend verification on the data and results an experiment depends on. Do not repeat checks of records whose sources have not changed.
- A missed date or failed control ends a stage with its stated reason. No open-ended extension.
- Write all research records in English. No infrastructure was provisioned, researcher contacted, result published or pushed, or core or CellGemma code changed.

## Candidate history

These conclusions reflect the dated searches linked below. The whole catalog received an initial single-reviewer screen. Only selected candidates received detailed review. Earlier stop instructions and candidate rankings in the stage records describe the decisions at that time. The current decision is above.

| Date | What was examined | What changed the decision |
| --- | --- | --- |
| 19 Dec | [Catalog and original rankings](../../history/claude-conjectures-2026-12-22/README.md#catalog-baseline) | 270 versioned dossiers screened, 14 scored and five protocols proposed. #266 bacterial spacer lengths fell short of the proposed comparison-group minimum. #290 sample identity had multiple competing audits. |
| 19 Dec | [#229 frog BRCA1](../../history/claude-conjectures-2026-12-22/README.md#deferred-229) | The missing-gene claim already had a direct public analysis. Existing searches cannot establish a deletion. No independently qualified animal. Defer. |
| 19–20 Dec | [Seven alternatives](../../../showcases/claude-conjectures/report/competition-2026-12-19.md) · [search record](../../../showcases/claude-conjectures/validation/selection-2026-12-19/README.md) | Direct scientific overlap or an announced case-specific effort deprioritized #152, #63, #25, #273 and #289. A [case-specific manuscript](https://doi.org/10.5281/zenodo.25456450) removed #235, the mite reserve. #49 went to deeper review. |
| 20 Dec | [#49 moth chromosome fragments](../../history/claude-conjectures-2026-12-22/README.md#earlier-focused-comparison) | One potentially distinct specimen, no independently verified carrier and no complete in-app workflow. A test of conflicting measurements remains possible. No pilot. |
| 20 Dec | [Exactly three further candidates](../../history/claude-three-candidates-2026-12-20.md) · [assessment](../../../showcases/claude-conjectures/report/three-2026-12-20.md) · [data](../../../showcases/claude-conjectures/datasets/three-2026-12-20/README.md) · [search](../../../showcases/claude-conjectures/validation/three-2026-12-20/README.md) | Two public efforts already addressed #252 mammalian PD-1 loss. #279 immune protein ancestry has old prior work and uncertain direction of transfer. #304 merited a small feasibility study. None met every criterion. |
| 21–22 Dec | [#304 selection studies](../../history/claude-304-2026-12-22/claude-304-development.md) | A direct competing audit missed initially changed the publication case. The Vienna inventory was reproducible. The proposed independent panel was too weak. Two artificial experiments showed why selection must be tested before interpreting the biology. |
| 22 Dec | [#304 source and control update](../../history/claude-304-2026-12-22/claude-304-sources.md) · [assessment](../../../showcases/claude-conjectures/report/304-sources.md) | A new grant notice raises competition risk. SKA3 offers a family control to investigate. CIC illustrates the risk of counting DNA duplications as new RNA copying events. Neither source list was recovered. |
| 22 Dec | [Final source search](../../../showcases/claude-conjectures/validation/304-sources/closure.csv) and [#60 selection](../../../showcases/claude-conjectures/report/60.md) | Saved prior research locally in 62596df4. Closed #304. Chose a repeated test on actual DNA molecules over another round of summary comparisons. |

## Paused candidates

Reopen these only on the stated evidence, with no new candidate search or ranking.

- **#49 moth chromosome fragments.** A documented additional carrier would make a long-read test worthwhile. [Decision record](../../history/claude-49-preliminary-review.md) · [detail](../../history/claude-conjectures-2026-12-22/README.md#earlier-focused-comparison).
- **#229 frog BRCA1.** A verified separate specimen spanning the proposed loss could distinguish a true deletion from a gap in an assembly. [Preliminary checklist](claude-229-preliminaries.md) · [deferred plan](../../history/claude-conjectures-2026-12-22/README.md#earlier-frog-plan).

## Keeping this record current

Update this report in the same change as any new finding, failed test, revised interpretation, cost approval or change of scope. Refresh the date, current decision, evidence links and [project status](../current.md). Append material changes of reasoning to the [decision record](../../decisions/conjecture-evidence.md). Keep stage-specific checklists, raw evidence and hashes at their linked locations. Preserve the eight files of the original review unchanged. A change in the public record requires a new dated snapshot. When the initiative closes, move this roadmap to history and update references.
