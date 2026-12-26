# Claude Conjectures research roadmap

> **Archived from the `liatir-60` worktree** on 24 December 2026. The research was carried out on `research/claude-60`, commit `1f852b617b5fc1937795a31dcb9f7061e8199d94`. This copy records the 23 December decision. Working instructions below belong to that research branch.
>
> Source report — `git show 1f852b61:.context/state/roadmap/claude-conjectures.md`
>
> Original figure — `git show 1f852b61:showcases/claude-conjectures/validation/60/primary/retention.svg`
>
> The figure is byte for byte identical to the original. The report retains its text, with the figure embedded below and research-only links listed as source paths at the end.

**Living research report · 23 December 2026** · Worktree `liatir-60` · Branch `research/claude-60` · Original step 1 rules in 8f71f018

Decisions and evidence standards[^1] · #60 experiment[^2] · [Candidate history](#candidate-history) · Detailed record to 22 December[^3] · Scientific Showcase[^4] · Original review[^5]

## Resume here

**#60 stopped on 23 December.** Liatir finished all four samples. The test required a loss of DNA differences starting at a chromosome end. Both ends kept two common DNA letters at every classifiable comparison position in the outermost windows. The limit was 10%. [Result and figure](./retention.svg).

**What we learned.** In the tiny freshwater animal *Adineta vaga*, line D5C3 showed a strong drop in DNA variation farther inside chromosome 6 at generations 45 and 81. A second measurement[^6] on the same files supports this regional pattern. The published study[^7] used a different comparison. Neither result shows whether the animals cut DNA out.

**Decision.** End this pilot before step 2. Between one and three million DNA letters from the start, all 20 consecutive blocks met the local threshold. That observation came after seeing the results. Replacing the test with those blocks would overstate the evidence. No step 2 sequencing download, disk move, paid machine or new candidate search.

![Marker retention at both ends of chromosome 6 in D5C3 at generations 45 and 81](./retention.svg)

**Evidence at selection.** Reconciled all 39 run and sample assignments, 12 file headers and 45 public document fingerprints against Table S1 and ENA[^8]. A deliberately swapped file checksum failed the comparison. The paired alignment template[^9] was checked against the Liatir registry without executing it.

**#304 closed on 22 December.** It asked whether changes made to RNA can enter inherited DNA. Our work bounded one explanation for the gap between two public analyses and found errors in our own detection methods. Explaining that gap needs the lists of individual cases behind both analyses. A final public search[^10] found neither, and the owner will not request them. Stop all #304 work. The evidence is kept in the detailed record[^11].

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
| 19 Dec | Catalog and original rankings[^12] | 270 versioned dossiers screened, 14 scored and five protocols proposed. #266 bacterial spacer lengths fell short of the proposed comparison-group minimum. #290 sample identity had multiple competing audits. |
| 19 Dec | #229 frog BRCA1[^13] | The missing-gene claim already had a direct public analysis. Existing searches cannot establish a deletion. No independently qualified animal. Defer. |
| 19–20 Dec | Seven alternatives[^14] · search record[^15] | Direct scientific overlap or an announced case-specific effort deprioritized #152, #63, #25, #273 and #289. A [case-specific manuscript](https://doi.org/10.5281/zenodo.25456450) removed #235, the mite reserve. #49 went to deeper review. |
| 20 Dec | #49 moth chromosome fragments[^16] | One potentially distinct specimen, no independently verified carrier and no complete in-app workflow. A test of conflicting measurements remains possible. No pilot. |
| 20 Dec | Exactly three further candidates[^17] · assessment[^18] · data[^19] · search[^20] | Two public efforts already addressed #252 mammalian PD-1 loss. #279 immune protein ancestry has old prior work and uncertain direction of transfer. #304 merited a small feasibility study. None met every criterion. |
| 21–22 Dec | #304 selection studies[^21] | A direct competing audit missed initially changed the publication case. The Vienna inventory was reproducible. The proposed independent panel was too weak. Two artificial experiments showed why selection must be tested before interpreting the biology. |
| 22 Dec | #304 source and control update[^22] · assessment[^23] | A new grant notice raises competition risk. SKA3 offers a family control to investigate. CIC illustrates the risk of counting DNA duplications as new RNA copying events. Neither source list was recovered. |
| 22 Dec | Final source search[^24] and #60 selection[^2] | Saved prior research locally in 62596df4. Closed #304. Chose a repeated test on actual DNA molecules over another round of summary comparisons. |
| 23 Dec | [#60 step 1](./retention.svg) · secondary check[^6] | The terminal test failed at both ends. No interval qualified for the excision test. |

## Paused candidates

Reopen these only on the stated evidence, with no new candidate search or ranking.

- **#49 moth chromosome fragments.** A documented additional carrier would make a long-read test worthwhile. Decision record[^25] · detail[^16].
- **#229 frog BRCA1.** A verified separate specimen spanning the proposed loss could distinguish a true deletion from a gap in an assembly. Preliminary checklist[^26] · deferred plan[^27].

## Keeping this record current

Update this report in the same change as any new finding, failed test, revised interpretation, cost approval or change of scope. Refresh the date, current decision, evidence links and project status[^28]. Append material changes of reasoning to the decision record[^1]. Keep stage-specific checklists, raw evidence and hashes at their linked locations. Preserve the eight files of the original review unchanged. A change in the public record requires a new dated snapshot. When the initiative closes, move this roadmap to history and update references.

## Source references

Each command opens a file from the original research commit in the local repository. Section names identify the relevant headings.

[^1]: `git show 1f852b61:.context/decisions/conjecture-evidence.md`

[^2]: `git show 1f852b61:showcases/claude-conjectures/report/60.md`

[^3]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-22/README.md`

[^4]: `git show 1f852b61:showcases/claude-conjectures/README.md`

[^5]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-19/README.md`

[^6]: `git show 1f852b61:showcases/claude-conjectures/pilot/60/paired-check/README.md` (section `#four-library-measurement`)

[^7]: `git show 1f852b61:showcases/claude-conjectures/pilot/60/paired-check/README.md` (section `#what-the-published-boundary-means`)

[^8]: `git show 1f852b61:showcases/claude-conjectures/validation/60/sources.csv`

[^9]: `git show 1f852b61:showcases/claude-conjectures/pilot/60/paired-alignment.json`

[^10]: `git show 1f852b61:showcases/claude-conjectures/validation/304-sources/README.md` (section `#closure-on-22-december`)

[^11]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-22/README.md` (section `#evidence-for-304`)

[^12]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-22/README.md` (section `#catalog-baseline`)

[^13]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-22/README.md` (section `#deferred-229`)

[^14]: `git show 1f852b61:showcases/claude-conjectures/report/competition-2026-12-19.md`

[^15]: `git show 1f852b61:showcases/claude-conjectures/validation/selection-2026-12-19/README.md`

[^16]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-22/README.md` (section `#earlier-focused-comparison`)

[^17]: `git show 1f852b61:.context/history/claude-three-candidates-2026-12-20.md`

[^18]: `git show 1f852b61:showcases/claude-conjectures/report/three-2026-12-20.md`

[^19]: `git show 1f852b61:showcases/claude-conjectures/datasets/three-2026-12-20/README.md`

[^20]: `git show 1f852b61:showcases/claude-conjectures/validation/three-2026-12-20/README.md`

[^21]: `git show 1f852b61:.context/history/claude-304-2026-12-22/claude-304-development.md`

[^22]: `git show 1f852b61:.context/history/claude-304-2026-12-22/claude-304-sources.md`

[^23]: `git show 1f852b61:showcases/claude-conjectures/report/304-sources.md`

[^24]: `git show 1f852b61:showcases/claude-conjectures/validation/304-sources/closure.csv`

[^25]: `git show 1f852b61:.context/history/claude-49-preliminary-review.md`

[^26]: `git show 1f852b61:.context/state/roadmap/claude-229-preliminaries.md`

[^27]: `git show 1f852b61:.context/history/claude-conjectures-2026-12-22/README.md` (section `#earlier-frog-plan`)

[^28]: `git show 1f852b61:.context/state/current.md`
