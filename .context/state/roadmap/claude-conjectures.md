# Claude Conjectures research roadmap

**Living research report · 23 December 2026** · Worktree `liatir-60` · Branch `research/claude-60` · Original step 1 rules in 8f71f018

[Decisions and evidence standards](../../decisions/conjecture-evidence.md) · [#60 experiment](../../../showcases/claude-conjectures/report/60.md) · [Candidate history](#candidate-history) · [Detailed record to 22 December](../../history/claude-conjectures-2026-12-22/README.md) · [Scientific Showcase](../../../showcases/claude-conjectures/README.md) · [Original review](../../history/claude-conjectures-2026-12-19/README.md)

## Resume here

**#60 stopped on 23 December.** Liatir finished all four samples. The test required a loss of DNA differences starting at a chromosome end. Both ends kept two common DNA letters at every classifiable comparison position in the outermost windows. The limit was 10%. [Result and figure](../../../showcases/claude-conjectures/pilot/60/README.md#primary-outcome).

**What we learned.** In the tiny freshwater animal *Adineta vaga*, line D5C3 showed a strong drop in DNA variation farther inside chromosome 6 at generations 45 and 81. A [second measurement](../../../showcases/claude-conjectures/pilot/60/paired-check/README.md#four-library-measurement) on the same files supports this regional pattern. [The published study](../../../showcases/claude-conjectures/pilot/60/paired-check/README.md#what-the-published-boundary-means) used a different comparison. Neither result shows whether the animals cut DNA out.

**Decision.** End this pilot before step 2. Between one and three million DNA letters from the start, all 20 consecutive blocks met the local threshold. That observation came after seeing the results. Replacing the test with those blocks would overstate the evidence. No step 2 sequencing download, disk move, paid machine or new candidate search.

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

**Compute, 23 December.** H3C4-133 finished locally in 21,729 seconds. The first three Liatir runs took 70,271 seconds combined, including 63,456.3 seconds in BWA-MEM with six threads. That includes file access. The stop canceled the proposed Linux temporary storage trial. [WSL virtual space](https://learn.microsoft.com/en-us/windows/wsl/disk-space) showed 652 GiB free but C had only 101.6 GB. No speedup measured. The following quote was unused. At 13:57 UTC, list-cpu-types (POD, 32 vCPUs) returned high stock of cpu3c in EU-RO-1 at $0.03 per vCPU-hour. Six hours with [120 GB of temporary storage](https://docs.runpod.io/pods/pricing) would cost about $5.86 assuming 720 hours per month. This illustrates price only. Preserve [BWA batch size](https://raw.githubusercontent.com/lh3/bwa/v0.7.19/bwa.1) and check output agreement before changing thread count.

**Verification, 23 December.** Liatir outputs matched their recorded hashes. Both four-library figures reproduced byte for byte. The original Plugin and the 19 December archive were unchanged. All seven verification suites passed locally (run 2026-12-23T19-41-55-123Z, 856 unit tests passed and 44 skipped). The separate Windows checkout required the four dependency installs in the CI workflow, SvelteKit sync, Git utilities and a local Python 3.13 environment providing python3.exe.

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
| 23 Dec | [#60 step 1](../../../showcases/claude-conjectures/pilot/60/README.md#primary-outcome) · [secondary check](../../../showcases/claude-conjectures/pilot/60/paired-check/README.md#four-library-measurement) | The terminal test failed at both ends. No interval qualified for the excision test. |

## Paused candidates

Reopen these only on the stated evidence, with no new candidate search or ranking.

- **#49 moth chromosome fragments.** A documented additional carrier would make a long-read test worthwhile. [Decision record](../../history/claude-49-preliminary-review.md) · [detail](../../history/claude-conjectures-2026-12-22/README.md#earlier-focused-comparison).
- **#229 frog BRCA1.** A verified separate specimen spanning the proposed loss could distinguish a true deletion from a gap in an assembly. [Preliminary checklist](claude-229-preliminaries.md) · [deferred plan](../../history/claude-conjectures-2026-12-22/README.md#earlier-frog-plan).

## Keeping this record current

Update this report in the same change as any new finding, failed test, revised interpretation, cost approval or change of scope. Refresh the date, current decision, evidence links and [project status](../current.md). Append material changes of reasoning to the [decision record](../../decisions/conjecture-evidence.md). Keep stage-specific checklists, raw evidence and hashes at their linked locations. Preserve the eight files of the original review unchanged. A change in the public record requires a new dated snapshot. When the initiative closes, move this roadmap to history and update references.
