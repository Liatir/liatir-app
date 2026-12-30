# Claude Conjectures research roadmap

**Living research report · 30 December 2026** · Worktree `liatir-conjectures` · Branch `research/claude-conjectures` · Includes the parallel session's `research/claude-60` up to 1f852b61 · Original step 1 rules in 8f71f018

[Decisions and evidence standards](../../decisions/conjecture-evidence.md) · [#60 experiment](../../../showcases/claude-conjectures/report/60.md) · [Candidate history](#candidate-history) · [Detailed record to 22 December](../../history/claude-conjectures-2026-12-22/README.md) · [Scientific Showcase](../../../showcases/claude-conjectures/README.md) · [Original review](../../history/claude-conjectures-2026-12-19/README.md)

## Resume here

**In plain words.** Some DNA molecules in the same tiny animal carry an extra piece. Others join the two sides without it. We have seen this even where the animal has just one copy of that part of its DNA. Two related species share about a third of these pieces, rare in both, so many are not recent additions. We still do not know which cells differ, or whether the animal really cuts the pieces out.

**Where we stand.** We looked for small RNA molecules that might mark the edges of these pieces. In the two files, signals at the same edges were rare and occurred on ordinary DNA too. We have no clear sign that the molecules mark where to cut. The files share one sample code, so we still need independent evidence. The [small RNA study](#small-rna-final-bill) cost $0.20. [Results in plain words](../../../showcases/claude-conjectures/pilot/60/small-rna/README.md#result-on-30-december-2026) · [Earlier checks and costs](#options-after-the-three-trials) · [Progress](claude-60-animals-enzymes-and-rna.md).

- **The first test failed on 23 December** and stays failed. It required a loss of DNA differences starting at a chromosome end. Both ends kept two common DNA letters at every classifiable position in the outermost windows. [Result and figure](../../../showcases/claude-conjectures/pilot/60/README.md#primary-outcome).
- **The second test was positive on 24 December.** It asked the actual question of #60: do molecules with and without a DNA segment both persist where the two chromosome copies have become identical? They do, at 11 of 11 places with reads enough to judge. Ordinary inherited differences, used as controls, kept both forms at 1 of 28. Simple inheritance cannot explain that. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/two-forms/README.md#result).
- **The third test ended unresolved on 25 December.** It asked the same question in 10 other lines and needed at least four with enough places to measure. Only two had them, because most losses are shorter than the published table suggests. [Reason](../../../showcases/claude-conjectures/pilot/60/other-lines/README.md#result-of-this-test-unresolved-stopped-at-the-founding-clone).
- **A second analysis of the same data was positive in both of those lines.** Its rules were committed before their data was opened. Both forms persist at 23 of 23 places with reads enough to judge, and at 1 of 59 controls. Separate code gives the same answer, and the stretch already known gave exactly the same counts. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/other-lines/README.md#result-of-the-second-analysis-both-forms-persist-in-two-other-lines).
- **We corrected our own count on 25 December.** We had published 25 of 25 and 13 of 13. Our rule let a place with too few reads count when both forms were seen there, and left it out when they were not. That favors a positive answer. Counting by reads alone changes the numbers, not the conclusion. [Correction](../../../showcases/claude-conjectures/pilot/60/other-lines/README.md#correction-of-the-count).
- **The fourth test also ended unresolved, and its second analysis was positive, on 25 December.** In some lines a stretch of one chromosome copy is simply missing. With a single copy left, a cell can inherit one form only. The test needed four lines and found three with enough places. New rules, asking for two lines that must agree, were made public before the descendants were opened. Both forms persist at 12 of 12 places and at 1 of 23 controls. No trace of the lost copy is left at those places, and the rarer form is a minority of about 11%. An extra copy in every cell would give about half. So molecules in one sample differ between cells or between animals. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/one-copy/README.md#result-of-the-second-analysis-both-forms-persist-on-a-single-copy).
- **Why it is not a discovery yet.** All lines come from one animal clone and one laboratory, and the wild animals add two groups of close relatives and one animal of a third. The rules of both second analyses were written after their planned tests had stopped, and the long-molecule test read places already seen. Anthropic had already proposed the idea. Above all, we do not know how the two forms arise, or whether egg cells keep the segment and body cells lose it.
- **Has someone published it?** The idea for this animal, by Anthropic. [Houtain's 2024 doctoral thesis](https://difusion.ulb.ac.be/vufind/Record/ULB-DIPOT:oai:dipot.ulb.ac.be:2013/374034/Details), read in full from the owner's copy, proposes DNA elimination in *A. ricciae* and other relatives. It concerns large regions near chromosome ends, and it asks why *A. vaga* does not show the same. Our first search on 25 December missed it, because it looked for papers and not theses. We found no publication of our specific measurement: both forms counted on the copy that remains after a loss, beside ordinary differences.
- **Public report.** The owner approved it on 25 December: [Do rotifers remove segments of their own DNA?](https://liatir.com/showcases/rotifer-dna-segments), source in [docs](../../../docs/showcases/rotifer-dna-segments.md). Since 30 December it also covers the two species and the unresolved small RNA test.
- **The fifth test was positive on 25 December, under the rules published before it.** It needed no second analysis. It read line P500_C18_E3 in long molecules, where one chromosome copy is left. Both forms are there whole at 8 of 8 places, against 0 of 11 controls. Our rules counted a ninth place, which turned out to be another piece of DNA. Neighboring segments are kept or missing together in 4 of 5 pairs. All eight places had already been positive in the short reads, and the five new places named in advance gave nothing. So it makes one line much firmer and does not widen the pattern. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/long-molecules/README.md#result).
- **The most useful finding was not planned.** This line grew from one egg. One egg with one copy should pass on one form, so the line should hold it in all molecules or in none. Instead, at 10 of 12 sites the share is the same as in another culture of the strain, mostly 3–7%. And no molecule with the segments comes from the lost copy, 308 against 0. This speaks against each egg carrying two separate genomes, the inherited explanation that Anthropic had left open. Both forms seem to be made again from one genome. [Numbers and caveats](../../../showcases/claude-conjectures/pilot/60/long-molecules/README.md#seen-while-checking-not-planned).
- **The seventh test gave one positive answer and one unresolved, on 26 December.** It asked the two questions above as a plan, in the other 22 lines, with rules published first. Each generation of these lines came from a single egg.
  - **Is the amount the same as in the first animals? Yes**, in 20 of 20 lines with enough data. At 543 places, 96% of 8,617 comparisons are within 2.5 times, and the segment vanished at none. Ordinary inheritance would leave it in none, half or all of the molecules.
  - **Could each egg carry two separate genomes? Unresolved**, as we had said before the run. Only one new place could test it. It speaks against, 0 fragments where 31 were predicted, and three lines were needed.
  - **All segments of a sample rise and fall together**, up to 2.75 times, and ordinary differences stay still. A changing number of one kind of cell, such as eggs or embryos, would do this. Nothing here shows that it is so. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/single-eggs/README.md#result).
- **The sixth test was positive on 26 December, under the rules published before it.** Every earlier sample was a culture, so two groups of animals would have looked the same. This one read single wild animals of other species, sequenced one at a time by the Sanger Institute (PRJEB63369).
  - **Does one animal hold both forms on the same chromosome copy? Yes**, in 6 of 6 animals with enough data. Both forms show at 1,164 of 1,435 places and at 9 of 2,794 controls. The places were found in one animal and repeat in others that are not its clone.
  - **Tardigrades**, sequenced in the same way, have no such place. So the laboratory work does not create the pattern by itself.
  - **Limits.** An adult can carry an egg or an embryo, so we still do not know which cells differ. Two of eight animals did not fit, and one of the three groups rests on a single animal. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/single-animals/README.md#result).
- **The eighth test is unresolved, on 26 December, with a strong count.** It asked whether the same few nuclei hold all segments, with a public library that records which pieces of DNA touched (Hi-C, SRR13348925). Two segments met 15 times, and chance gives 0.7. Our rules also asked that the library be large enough to predict at least 10 meetings for one group of nuclei, and it predicts 9.5. So the verdict is unresolved and stays so. The count points to a few nuclei that keep many segments at once. No other public library can repeat it. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/nuclei/README.md#result).
- **The ninth test is positive, run on 26 December and published on 30 December with the owner's permission.** It asked whether the pieces are removed again and again, or have just jumped in. A new arrival would not sit at the same place in another species. Two wild *Adineta* species share about a third of their comparable pieces at the same places, rare in both: 105 of 300 and 116 of 388, against 2 of 1,822 ordinary insertions. So many pieces are older than the split between the two species. It does not show cutting. The two species are close relatives, and 13 and 18 of the shared pieces are identical in both, which we cannot explain. [Result, checks and limits](../../../showcases/claude-conjectures/pilot/60/species/README.md#result).
- **[The article](claude-60-nuclei-and-species.md) still awaits the owner's permission.** Keep the draft private.
- **Still unavailable.** Single cells and separate egg and body samples of one clone.
- **Not planned**
  - **Eggs against whole animals.** Egg DNA is public (PRJNA558051, line L1), but it is one library and Anthropic already compared it.
  - **The 11 wild clones called *A. vaga* L1 to L11 (PRJNA498886).** Only 12–15% of their reads match our reference, against 95% for our clone. They are probably another species, as Anthropic also says, so our places cannot be looked up there.
- **Money.** On RunPod the second test cost about $2.80, the third about $2.15, the fourth about $2.10 and the fifth about $1.25. The owner approved up to $40 for tests 6 and 7 together, which cost $15.39. $26.84 was left when tests 8 and 9 started. They cost about $1.60 together.

**What we learned.** In the tiny freshwater animal *Adineta vaga*, line D5C3 showed a strong drop in DNA variation farther inside chromosome 6 at generations 45 and 81. A [second measurement](../../../showcases/claude-conjectures/pilot/60/paired-check/README.md#four-library-measurement) on the same files supports this regional pattern. [The published study](../../../showcases/claude-conjectures/pilot/60/paired-check/README.md#what-the-published-boundary-means) used a different comparison. Neither of those two results looked at the segments.

**Local computing limits, for reference.** Step 1 was slow because its files sat on drive E:, a spinning disk that WSL2 reaches through a slow link. BWA used about 1 of 6 cores on average. WSL2's own disk is a 312 GB file on C:, which has about 95 GB left and does not shrink. The second test therefore ran on a rented server, in under two hours. A repeated alignment there matched the local one record for record. The long reads of the two decisive stretches of the third test are kept in `E:/liatir-60/work/other-lines`, and those of the nine places of the fifth in `E:/liatir-60/work/long-molecules` (1.5 GB). The full alignment of the founding long reads and the complete records of the seventh test are in `E:/liatir-60/single-eggs` (9 GB).

**Evidence at selection.** Reconciled all 39 run and sample assignments, 12 file headers and 45 public document fingerprints against [Table S1 and ENA](../../../showcases/claude-conjectures/validation/60/sources.csv). A deliberately swapped file checksum failed the comparison. The [paired alignment template](../../../showcases/claude-conjectures/pilot/60/paired-alignment.json) was checked against the Liatir registry without executing it.

**#304 closed on 22 December.** It asked whether changes made to RNA can enter inherited DNA. Our work bounded one explanation for the gap between two public analyses and found errors in our own detection methods. Explaining that gap needs the lists of individual cases behind both analyses. A [final public search](../../../showcases/claude-conjectures/validation/304-sources/README.md#closure-on-22-december) found neither, and the owner will not request them. Stop all #304 work. The evidence is kept in the [detailed record](../../history/claude-conjectures-2026-12-22/README.md#evidence-for-304).

## Owner priorities and working rules

- Scientific value and a credible original publication come before cost. Previous budgets applied to the tests for which they were granted. Only [tests 8 and 9](claude-60-nuclei-and-species.md) had no ceiling. The owner reported $25.248 on RunPod on 27 December. The [new plan](claude-60-animals-enzymes-and-rna.md) uses the available prepaid credit for A and B under the [29 December authorization](#revised-credit-authorization). No C spending is authorized.
- Prefer a decisive test on raw sequencing data with a useful result within three weeks. Competition alone does not disqualify an idea. Liatir's advantage is depth on raw data, not speed.
- Do not contact researchers or data holders. Choose questions that public data alone can decide. One exception since 30 December: a single email about the origin of some public files, which the owner sends personally ([decision](../../decisions/conjecture-evidence.md#30-december-2026--the-two-species-are-published-and-one-email-is-allowed)).
- All computing runs on RunPod, even small jobs, with several servers at once when that finishes sooner (owner, 26 December). Only editing, commits and repository checks run on the owner's computer.
- All scientific processing runs inside Liatir, including study-specific .lia Plugins. Never drop or shrink a test because Liatir lacks a function: write a Plugin, or use an API Connector or MCP through Liatir, so that everything can be repeated in Liatir (owner, 26 December). This covers side numbers and figures too. Shared cases are useful for validation. State separately when an observation comes from a genuinely new event or family.
- Keep this page short. **Resume here** is the owner's status: plain words, every technical term explained. Evidence goes in the Showcase. A closed stage moves to a dated history file.
- Spend verification on the data and results an experiment depends on. Do not repeat checks of records whose sources have not changed.
- A missed date or failed control ends a stage with its stated reason. No open-ended extension.
- Write all research records in English. No researcher was contacted, and no core or CellGemma code changed.
- The whole record is public on `main` since 25 December, by the owner's decision ([decision](../../decisions/conjecture-evidence.md#25-december-2026--the-research-is-public-on-main)).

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
| 24 Dec | [#60 two-form test](../../../showcases/claude-conjectures/pilot/60/two-forms/README.md#result) | Exploratory and positive: 11 of 11 candidates deep enough to measure and 1 of 28 controls keep both forms in D5C3. |
| 26 Dec | [#60 lines grown from single eggs](../../../showcases/claude-conjectures/pilot/60/single-eggs/README.md#result) | The share of each segment is kept in 20 of 20 lines. Whether each egg carries two genomes stays unresolved. |
| 26 Dec | [#60 single wild animals](../../../showcases/claude-conjectures/pilot/60/single-animals/README.md#result) | One animal holds both forms on the same chromosome copy in 6 of 6 animals that count. Tardigrades have no such place. |

## Paused candidates

Reopen these only on the stated evidence, with no new candidate search or ranking.

- **#49 moth chromosome fragments.** A documented additional carrier would make a long-read test worthwhile. [Decision record](../../history/claude-49-preliminary-review.md) · [detail](../../history/claude-conjectures-2026-12-22/README.md#earlier-focused-comparison).
- **#229 frog BRCA1.** A verified separate specimen spanning the proposed loss could distinguish a true deletion from a gap in an assembly. [Preliminary checklist](claude-229-preliminaries.md) · [deferred plan](../../history/claude-conjectures-2026-12-22/README.md#earlier-frog-plan).

## Keeping this record current

Update this report in the same change as any new finding, failed test, revised interpretation, cost approval or change of scope. Refresh the date, current decision, evidence links and [project status](../current.md). Append material changes of reasoning to the [decision record](../../decisions/conjecture-evidence.md). Keep stage-specific checklists, raw evidence and hashes at their linked locations. Preserve the eight files of the original review unchanged. A change in the public record requires a new dated snapshot. When the initiative closes, move this roadmap to history and update references.

## Source checks

27 December 2026. Rules fcf74518 verified on main at 21:59 UTC. RunPod mnwm5tj8uixhf3 started at 21:59:37 UTC, 8 cpu5g processors at $0.368/h plus 120 GB temporary disk. The first export changed line endings and failed the source fingerprint check before any request. The exact public file passed. Liatir 1.2.0 ran [Source checks](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md) 1.0.0, bundle SHA-256 `5c9201288c4785e06781b89ab9e7cc17c5e4cacde2b614238c5b5f47059f84c3`, from 22:03 to 22:04 UTC.

| Group | Liatir run |
| --- | --- |
| Common | 3a3d432a-0fed-4e52-a399-93a5dafff843 |
| Animals | 3925eb6b-bf4c-4a0f-96dd-cc202b71f445 |
| Enzymes | 44641ab9-f594-4b33-96d7-e44122181cf9 |
| RNA | eacd706c-0339-46d5-8bd4-4af99f4656d4 |

The conjecture names water flea lines without mapping them to individual accessions in the test description. No substitute. Review additional pages, the audit and the archive records before any comparison.

Follow-up requests in 4b0d842a finished at 22:08 UTC. Bundle SHA-256 `d667353e4e5fb8c703da2af5e9a8083a4809e5b5cdf635f00c7db9425430282c`. Further papers and audit a02d4419-057a-48de-bde6-859129a319e1, animals 9dfc3f59-85f7-4abb-adb6-a953d104484c, enzymes 025d22f4-2f7d-4f5b-abc8-ceee47af3aa3, RNA f9cbe85f-903c-45b6-bf79-ad40b16ff243, animal links f7078c29-5348-446b-9a6a-213e012f24b7 and RNA links a0054ebb-a335-4ccc-893a-3b563a82818f. The [audit](https://github.com/rpinho/claude-conjectures/blob/905c061a6f5234bacbef154f7b57024ae833e6a9/leaderboard_100.json) distinguishes 760 events from 756 positions and reports 265 supported on two platforms. Its summary gives no site list for an overlap count. Keep the claim outside our denominators.

## Archive union

At 22:12 UTC [Source checks](../../../showcases/claude-conjectures/pilot/60/follow-up/review.py) e05c7d02, run c08bdf33-5db8-4df9-b2da-c6943aabde36, joined the two RNA archives. The [independent XML count](../../../showcases/claude-conjectures/pilot/60/follow-up/recount.py) agreed on all 155 run identities. The taxonomic ENA query found 142. Direct project reports recovered the missing records, so the complete set of 155 is also available by combining ENA queries. PRJNA1142504 has 16 records. Verify their labels against [the original report](https://doi.org/10.1186/s12915-025-02272-1) before interpreting them. RNA table SHA-256 `46931c2883d74b13ea61bef495b8553536dcd53f5231145f621b8c5d60f8e39f`.

Fourteen records share read fingerprints, eight have different base counts between archives. Exclude ambiguous repeats. SRR3185495 and SRR3187155 share SAMN04514955. Keep both reserved. Check whether they can constitute two independent biological samples. The other runs were ed081c6f-97ee-42c3-a2dd-a51130d6d31e for identity checks and 98f8d95b-8b38-4aba-9365-a7b97c34b45c for long-read records. Some BioSamples and the first GoaT request failed. Use accession-specific records and numerical taxonomy IDs.

Specimen metadata 774de273-c2c0-4cb0-8baa-2768d6a68de3, version lookup 6ebbeaaf-e0cb-4ebb-b0c0-b0b6adf95c68 and numerical GoaT requests 9e6ea770-6157-484f-967d-4b791ef41559 ran under 9933a708. The [PiggyMac article](https://pmc.ncbi.nlm.nih.gov/articles/PMC2779751/) identifies GSPATG00016627001. Check the translated record XP_001449211.1 against UP000000600 and BAI68043.1 and BAI68044.1 against UP000009168 before scoring. The Eurytemora sample is a pool of males and females. No verified pair yet.

At 22:21 UTC [the new screen](../../../showcases/claude-conjectures/pilot/60/follow-up/screening.py) 6ee694a0-f98c-43bd-98ba-09c30af5df6b and its separate aggregation agreed on 338 nominal species, 46 with multiple sample IDs. The new whole-label rule found 646 at 5 Gb. This is a different screen. The earlier 411-row list and its exact query were not in the research checkout. The five outside the seven named groups in the new screen cannot identify the original ten. The Eurytemora pool has nominal depth 5.77 per copy, using an estimated genome size from relatives. Both sources and the original paper agree on eight ground and eight flight records for Rob1.

Liatir mapping a1aaaab2-070d-4a1e-b958-1b9ce4f2822e and [admission check](../../../showcases/claude-conjectures/pilot/60/follow-up/accessions.py) d218fe95-3be6-4860-93fe-ed803c239dd6, revision 1bf62da6. Both implementations found 39,349 and 26,878 protein entries, respectively. Only BAI68044.1 exactly matched an entry (Q22BD4). Check alternate versions of the other controls before assessing fairness. No scoring.

Follow-up references 0aeedb24-78fb-4009-a3d0-963157d18d3b and [alternative version check](../../../showcases/claude-conjectures/pilot/60/follow-up/versions.py) fe6acf26-ac0a-46c9-ad62-4d1315017c8f, revision 9cee0d3b. Tpb1 has a shorter match W7XIA7 (100% identity over 88% of the query). PiggyMac has no near match in this release. The closest alignment covers only 26% at 23.529% identity. Before declaring the comparison unavailable, check complete alternative annotations without adding individual answers.

Additional metadata 1ebc2e11-72a1-4f00-a1ac-c9ef9c3ccc5b and catalogue check 7e265733-7d1b-410e-ae28-eb9accdc98ef (a3f35f71). [Source evidence, limitations and reproduction](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#source-review-on-27-december). The source server was deleted at 22:30:33 UTC (fresh GET 404). Elapsed 30 min 56 s. Before deletion the 53,194,351-byte copy verified at SHA-256 `9c3158dd547c757c65846519a4b5c8efb503891e3df69dc01b625dd13dd103f6`. Account balance fell from $25.2482075878 to $25.05692653. The final itemized bill for mnwm5tj8uixhf3 is $0.18965708045 compute and $0.00833333354 disk ($0.19799041399 total, 1,855,341 ms).

## Founding DNA controls

28 December 2026. Revision a7b192e5 on public main, archive SHA-256 `98112ac8ac8e455bb6b1d793c0604ea8f882244bd989b1a1caa280dcd57b1d23`. Shared server aqw2oe0xd8j9yb, EUR-IS-1, created 11:16:26 UTC. Verified 32 processors, 128 GB memory, 480 GB temporary disk only, $1.472 per hour before disk and automatic stop at 14:46 UTC. The [stage script](../../../showcases/claude-conjectures/pilot/60/follow-up/dna.sh) separates the two sets of records. The copied source archive verified again before reuse.

Landmark requests e0725763-8366-4fda-90a3-af0871b51b8a, revision f3ece508, source bundle SHA-256 `71e274c830ef8eb6fd65f56ef3c275f8edfc27f2e3c77ab0a8b3430b306dea63`. Edmond search returned a challenge page. Its absence of usable coordinates cannot count as failure to recover a biological join. The worm GEO entry supplies processed tracks and PRJNA882448 supplies raw records.

## Control identities

28 December. [Requests](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/alternatives/requests.json), 0826254f-d331-4668-bf36-ef82b27dccf6. NCBI verifies *Brachionus asplanchnoidis* GCA_025491095.1 and *Proales similis* GCA_019059635.1. [Two parsers agree](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/refseq.json), run 63132252-95d9-4b2a-bf5f-37d73e9b71ab, bundle SHA-256 `3d7d8d77e88e69c49d63517ae70b0965b80c5162c1077c44c1ccab04346e918b`. RefSeq GCF_000165425.1 contains XP_001449211.1 among 39,642 proteins. GCF_000141845.1 has only 463 proteins. GCF_000189635.1 has 26,996 and contains full Tpb2 (XP_001030237.2). XP_012654321.1 matches Tpb1 for all 1,199 of its residues, 88% of the 1,363 in BAI68043.1. Check the original locus and the repair protein. These are identity checks only.

[The small RNA paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4858778/) describes two biological wild-type replicates, indexed 50-base HiSeq sequencing and about 21.7 million reads of protein-bound RNA. [The archive records](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/landmarks/requests.json) label SRR3185495 and SRR3187155 WT replicates 1 and 2, different experiments and files, 8,632,279 and 13,152,441 reads, but one BioSample. The earlier GA IIx untreated and irradiated comparison in the paper is different. Treat the pair as reported biological replicates in one study. Preserve the shared specimen identifier and require agreement. Neither file opened.

Reference pair requests df3cec3f-dfd3-4316-8bd1-1809f00b98f4, revision 2b8a415b, bundle `883149ce4e5e69ea4a264d069c57b0ec4b6b80c4829a4dfeafec02feb9a6d50b`. Six ciliate assemblies, CEW1 and the Ku80 supplement were located. TTHERM_000309879 is the shorter protein's annotated locus. On 28 December at 11:29 UTC interrupted both partial ENA transfers before alignment. Only the genome and gene annotation had verified. A slow connection would have exceeded the transfer limit. [Resume](../../../showcases/claude-conjectures/pilot/60/follow-up/resume.sh) using the same inputs, expected sizes and checksums, retaining both failures.

## Reference pairs

28 December 11:34 UTC. [Run 2840da0b](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/pairs.run.json) under d97f796c, bundle SHA-256 `3d8a04c7e324ca452e8d1c5ad0b3d8bd13421ce33ccb9efd5cd5cf9367b221ab`. [The first panel](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/pairs.json) locked 32 unique sites in each of *Blepharisma*, *Paramecium* and *Tetrahymena*. The independent reconstruction from the references recovered all 64 labelled forms per species with no false positives among 64 capped and interrupted examples per species. Coordinates are inferred, not matched to Edmond. No evidence yet from these raw read collections. The first transfer recovery (978e54ea) rejected a valid wildcard instead of the total length. Stopped before analysis. The corrected transfer 3a0572e8 checks byte positions and the final total, with regression cases for wrong length, status and offsets.

At 11:39 UTC [locus mapping](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/locus.py) 0ba82c72-b701-45db-bd20-579e95808ff4, bundle `321271dada1b23eecbb59ab780674b06a52a2735f84c8729c9f5a6f62c163292`. The 3,600 coding bases for XP_012654321.1 align exactly within the published AB544065.1 transcript. The [Ku80 paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC7161955/) supplies labelled sequences in S1. The first 717 residues align at 99.163% identity to XP_001426860.1 (A0BLP5), compared with under 74% for the other two long Ku proteins. The Ku80a control instead maps to XP_001432583.1. These are provisional assignments until independently checked.

[Independent assignment](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/locus-recount.json), run 212cc961-b1f2-4492-984b-b5b8de284c46, bundle `edaf7303f6694bbcde1c0272152cbaeaa41e993116f286fc860669c321407b7c`. Both assignments agree. TTHERM_000309879 is the only long coding sequence found in AB544065.1. The released protein lacks the first 164 residues. The full Tpb2 maps to TTHERM_01107220. Ku80c maps to XP_001426860.1 (A0BLP5 entry 90, sequence 1). Additional [catalogue records](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/panel-links/requests.json) 140a46c4-2795-4d70-86e7-5a8d4cb03c11, revision 8f77c129. The AlphaFold release request failed. Check coverage separately.

Transfer recovery. The mirror returned incomplete responses and timed out on individual 32 MiB requests. Reuse complete ranges, reduce the failed range size, and let the next file part proceed while slow parts retry. Keep each attempt in a separate run and the original size, range and file checks intact. No unverified data used.

## Methods project and comparison animals

Revision 913a5acd, [other animals](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/project-recount.run.json) 6abac78a-2ce6-4f84-b5fc-00a907bc45b8, SHA-256 `e8afaf67f2e1c02b4877be76e25894e8c55fc88f50b145c81b02f8a1dc2b2537`. Independently reconstructed eligibility and positive counts from the published second Pilatobius animal ERR15611237. None positive among 212 measurable controls, no qualifying candidates. The earlier discovery in ERR15551148 had no candidates in 53 Mb. There is no candidate to test for an exact join. PRJEB41162 has 245 records, all Hi-C. Three ENA file reports for the worm projects were empty. The first technical run stopped there. PRJEB36817 has 433 records. [Project links](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/project-links/requests.json) 01c092b2-45e4-43cc-b3a9-303f40ec2913, [RNA sources](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/rna-controls/requests.json) 578496f4-6682-4783-b9c0-b87b4ebd389c and [model sources](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/model-links/requests.json) c1dfd26b-aa6a-46a6-bee4-a3f665381a15 under bundle `a9e58ebb75b287288e7164cd4b18efc3dd300ed85453667b9af043f433411517`.

## Control catalogue

Revision f7ccca99, [catalogue](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/catalogue.json), 84781999-3abd-452d-8202-1f9fcaf41d1e, bundle `d2ee1f3c22ed93727ac19bc66987a9371020bea22215e73d89abfaacc713f5ef`. Across both organism releases, two parsers agree on every exact-sequence link. In *Paramecium* 37,835 of 39,642 RefSeq proteins map to at least one linked entry (37,543 distinct entries). In *Tetrahymena* 23,625 of 26,996 do (23,606 entries). The Tetrahymena Genome Database version 6 independently lists TTHERM_00309875|TPB1 at 1,199 residues, TTHERM_01107220|TPB2 at 1,220. No changes to the complete RefSeq sets. The newer *A. vaga* annotation provides 31,582 genes, 32,378 proteins and 889 genes with multiple transcripts. Its older GenBank release lists regions and gaps only, so no protein aliases can be inferred from that file.

[Replication links](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/replication/requests.json), d9dc06b3-83af-4c56-9d60-4952aeac6fe8, and [family links](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/family-links/requests.json), dad4e975-05b1-4f56-8e05-b73544c243dd, revision 78d4dc49. *C. parvicauda* and *C. monodelphis* reads were filed under PRJEB36817. The species search for *C. auricularia* gives no WGS records. This is a retrieval limit.

## Interrupted copy

On 28 December server aqw2oe0xd8j9yb stopped automatically at 14:47 UTC (started 11:16:26 UTC). The three transfers under fb25ed94 finished at 12:04:38, 12:06:11 and 12:17:20 UTC. Caps and raw stages (8c50fa0f) exited successfully at 12:14:08 and 12:20:50. Both founding scripts ended at 13:00:34. No control pass can be inferred from these exit codes. The automatic stop removed the temporary container before these outputs had been copied. No mounted disks. RunPod confirmed container removal, an execution request returned 409, deletion returned 204 at 22:06:56 UTC and a fresh lookup returned 404. [Billed](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/rentals-1-2.json) $5.16540583 compute and $0.22777778 disk. The first two rentals cost $5.59117403 in total. The previously checked source archive and copied results above survive. Repeat only unverified controls and the acquisition needed to reproduce them. Save every result off the server as it finishes.

The model request (cd3f6969, bundle 28aeb637) stopped at 11:58 UTC after repeated HTTP 429 responses. This is a service limit, not a missing structure. The website offers bulk files for 48 organisms and Swiss-Prot. Neither control proteome appeared in the version 6 directory. The old Single eggs lock (03c80977, preview 705eb562-07f0-4fb8-95b4-58d1204d23e4) has full coordinates and counts but no segment strings. The first preview stopped at that missing field. Compare all recorded fields against fresh discovery. Use the actual molecules for missing sequence. Do not treat coordinates as sequence proof.

## Control recovery

The [recovery path](../../../showcases/claude-conjectures/pilot/60/follow-up/recover.sh) reuses the saved metadata and verifies the six ciliate assemblies against their previous checksums. The worm control accepts a single published accession. Its artificial-data option is never used. The DNA reconstruction compares all deposited fields, including fragment counts. Check the original and new sequences only where both exist. Never infer a control pass from a job exit.

## Receiver check

Public 015c4362 verified on main at 22:12:38 UTC, before rental p3kgke1rdygpoh at 22:12:50 UTC on 28 December. EUR-IS-1 cpu5g 32 vCPU, 128 GB RAM, 480 GB temporary disk only. Stop by 01:42:44 UTC on 29 December. The 27 December source archive verified again (SHA-256 `9c3158dd547c757c65846519a4b5c8efb503891e3df69dc01b625dd13dd103f6`). A separate on-host process listens for completed manifests, accepts only the expected names and acknowledges a copy after separately hashing it on the owner's machine. Test archive `c5f594420884fd705f1dbb41d28aecfc4002f248100abcead8f06b3b551eece7` matched at 22:14:26 UTC before starting recovery.

## Restored reference files

Source checks b47d2052, run a0fd7216-b1f3-403a-9d55-987f4af7b0c2. The [ledger](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/retrieval/requests.json) identifies the nine GenBank controls and 88 mobile element records by the same SHA-256 values as before. The [provider's cloud instructions](https://github.com/google-deepmind/alphafold/blob/main/afdb/README.md) require a Google Cloud account and describe v4 proteome shards. The version 6 reference directory does not list the two required species. A URL for the algal assembly returned 404. Use the assembly directory listing to locate the exact name. Recovery bundle archive `23df039aa8537c7df0497a477d56dcb1471305f9b1a706fb554e7f579a2ea13f` and source archive `480c061b6bb61c5d3d1a695e214514879eaf73c8b249b033d4f7c280708db714` verified off host.

## Restored reference panels

Other animals 043c0332-ee5d-4a8c-a309-f83603f81dd7. The three 32-place controls pass again after checking all six assembly fingerprints. Archive `66080e14da16a33101427a2b832dc64310c873228e3e6fb5c5a1fc4f70a72efc`. Source checks 70ef4af0-fd5b-4106-9592-2c6a6b4c7288, revision 8de8bd1e. Both UniProt metadata tables returned. The original algal assembly directory is GCF_000147415.1_v_1.0. Its checksums are available. Archive `2fd959c8961cbbe680797e6fb67c695ee8577bd89088e1ab80d9ce965a12ceef`. Both verified off host.

## Local traps and model access

[Other animals](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/traps.json) 9c2562e7, bb6f5b1c-9778-44e4-a50d-1f3f509b5ef5. Eight of twelve challenges reached local site classification. The full method returned the two intended positives only. Recount agrees on locked sequence votes, support, reach and spacing conditional on the original copy assignments. A local control cannot test the genome-wide exclusion for mixed animals. Archive `82a23d50ae0d79e3296842fc9ba82b8977f4c9a690466e33f031e9bfbbb48d55`.

[Candidate enzymes](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/access.json) 5bd08031, c246f1e7-982c-42ce-b73c-15507479ef1a. Both historical table hashes agree. The sorted accession and sequence hash list has 61,149 entries, SHA-256 `74a2635f3e98299d99263137513543f0e39ae96bf0ea0712bf736613b95ddbc4`. 128/128 responses in 134.707 seconds. Archive `7d3ad587f6721fed82ccde769c4e6e02c81f804fee1e2d207fc4af7a2a01ce81` verified off host together with the local trap archive. A complete retrieval at this rate needs about 18 hours on a small CPU server. Neither ranking nor B2 has started.

## Recovered inputs

All archive sizes and checksums passed in runs dea416af-d67f-4348-aa05-6a26e79d3843 (worms) and 8027b904-775d-406e-bb98-61c19ca8ac6b (founding reads). Both alignments launched at 22:31 UTC on 28 December. The 26,905,274,098-byte founding long read file took 739.724 seconds including verification. Verified export SHA-256 values `1a84425093e3ba5e1754d03e98e9c95297e7ca01d64a326bbcbf6995a293fad5` and `0be9325622af41e8787eacc8fb424ccc2ddf4715c1a3b06508c9c4a0537d197d`.

Candidate enzymes e3e5fd1b-7b76-44a2-b2ff-272b2cb67845 on p3kgke1rdygpoh, bundle `afdfc6289d6312518f63f5382e125bdd5368c435f21c16e262f65cb25efd5bf3`. Both parsers agree on all 128 control sequences and their confidence values. Verified export `4784ea9946c63228d9647130ee73c81cd677f4a18ff7214f186de1f66bd6bcaf`. Rental 4v0brir2psdz7k began at 22:31:00 UTC, cpu5g 2 vCPU and 8 GB RAM at $0.092 per hour, 30 GB temporary disk only. Stop by 19:40:54 UTC on 29 December. No new animal or RNA library selected.

## Deposited transcripts

[Source queries](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/expressed/requests.json) and [deposit](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/transcripts/requests.json), 2cb40dab, 9f7eaa37-8a88-492e-9e16-900043b1d64a and 5e84e211-36e0-4c78-b580-27fc3c51fb92. Thirteen independently deposited messenger sequences were retrieved. Partial records are eligible for checking placement only. No library reads. The Europe PMC full text returned 500, so that request cannot add evidence to the article check. Verified source copy `05690020591f409f5d263ecfd14692ea3e05b96b652297475fbd7dbe5348f759`.

## Capped worm breaks

[Oscheius tipulae](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/caps.json) run dadaddbb-7243-4ab3-8a32-8fb15eb5d09a, bundle 0c0570f9. Both mates give 101,238,803 records each in SRR21641101. There were 50 attributable host anchors. The strongest qualifying anchor on each of the 12 chromosome sides gave no internal match of the required length, including reads lacking a cap. The positional recount agrees. The sites are reconstructed from the CEW1 assembly and cap evidence. This does not exhaust other possible breakpoints. Verified export `13e8ed583d895413a7eeef0bc1379104fd6119fb6448e0440bf3948990bf60d8`. The two-processor receiver test `46b28e472854766322461d58314e2a49c2afe516acef15f4d2ba2ff24b0caa3d` passed before the structure batches.

## RNA placement and roles

[Initial placement](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/placement.json) at 3812f1f3, Segment RNA a3d9f958-5418-4738-bcc5-16aba7dc1f71, bundle f909219a. Minimap2 2.26-r1175 and an independent alignment parser agree on eligibility. EU643497.1, EU643498.1 and EU643499.1 qualify before masking. The E. coli, Chlorella and mobile element control references have checked fingerprints. [Roles](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/roles.tsv) account for all 155, with the two trials and two short records kept apart. PRJNA680543 has four sample identifiers left for DNA verification, PRJNA962496 has 53 and PRJNA1142504 has 16. The register is broader than the originally reported 41 for PRJNA962496. Neither sample identity nor strain is proven by this count. Verified archive `6f7a4cce53f40ea4e128f311eda9eb28e34dcab3a1e829c17cc956511778a2da`.

## RNA design and ciliate receipts

Source checks 6a12688a-817d-4a60-9fdc-af4c6e79593b, bundle 6ec3a433, 3e57dcc6. [PRJNA962496](https://www.ncbi.nlm.nih.gov/bioproject/962496) reports 15 hydrated, 11 drying, three after rehydration and three irradiation series with four at each of three times per series. Neither a count from that description nor the original 41 can assign a condition to one accession. The BioSample search flags an invalid search field. Use the actual aliases and keep ambiguous conditions apart. [The small RNA paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4858778/) reports 25–32 bases with a peak at 29, antisense Athena reads and Avmar1a in a flank. Avmar1 control sequence DQ138283.1 represents the family only. The original adapter sequence is unspecified. Verified source archive `51f4fbcdc548508a91124733308996787b77205b4872deb6e84136311d473220`.

Other animals 4826a211-01aa-4f9c-85fb-e364b180b84b, 015c4362, three [raw ciliate inputs](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/ciliate-files.json) verified, export `7dfcc9882c41de4d73c6fbc27dcaf22a518cee7aa8bc8050e2980ff48a228041`.

## Raw controls and specimen register

[Raw ciliate sequences](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/raw.json), 78521ca4-1e68-43c5-843d-ef0dafce1c04. Two programs agree on the identities and counts of matching reads in the fixed four-billion-base prefixes. Of 32 sites per species, intact and joined exact sequences respectively occurred at zero and one in Blepharisma (ERR6548140), zero and zero in Tetrahymena (SRR15687574), 30 and one in Paramecium (ERR15934781). The last run has 367 intact matches. These are control preparations. A missed exact string is uninformative about absence. Export `c36902489f42b03040c4cbde0a5a9d2f2bdd3516706996b164a295bdb7c8cd3a`.

[Specimen register](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/specimens.json) at 8efe29b7, run 778d2f2d-30db-4ec6-b528-4cc4f18ad7fa. The original source profile name was occupied, so no job started in that profile. A fresh directory used the same bundle. File-level deduplication gives 438 labels, 387 with nominal depth and 24 species with two or more such labels. Eight species have two or more labels with the screened metadata fields. This is an upper bound under that filter. Three fish species use whole blood. A tissue can pass a whole-keyword search. Verify the remaining labels before suggesting any C list. Export `d116b9b64a6f85476aa06f4a19edad5abac54a11403c6365b41fc27d91e7b34d`, verified as for raw.

## Preparation audit

[Source check](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/specimen-detail/requests.json) efb3bf8e-6740-4d21-9fae-4bc21e701212, archive `7b1b516b45a83d749e21dcf405e62978f0b5fdbf77cb429ecba267c9d1f37b9d`. Maylandia, Diplotaxodon and Rhamphochromis use whole blood. SRR31402153 excludes the abdomen despite the whole-insect label. Helicoverpa has single animals but SRR16121629 uses continuous long reads and the other animal is a pupa. Tetranychus strain records and the C. elegans treatment replicates do not verify single animals. Ostrinia nubilalis SRR29644392 and SRR29643407, females from different strains, remain a lead only. The input text omits the material after “extraction was performed from the”. No verified usable depth or independent replication. None enters B1.

The extra approximate check 4b3a3cb2-c311-45c7-94bf-47e568909a49 stopped before mapping on the first paired anchor. The diagnostic parser had omitted the uppercasing used in the two original reference parsers. Require exact agreement on both anchors and the entire intervening sequence after case normalization. No change to exact counts. Failed archive `b9e71ac95a90d39dbbac9f1955dda999f22e52e4c36223c45495d3a31a7eb05f`.

## Control model handoff

On 4v0brir2psdz7k, run 3f975e8c-78b8-49c0-ab20-0cd6e6210ef8 at 22:55 UTC with 7a84fa1f, bundle `cbdea42e7ccb3368e00ba3b1c8185f1b21f4b4d9b9855868ba216868f184e9a8`. [The first 128 receipts](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/prefix.json) reproduce identically, including the independent checks. The new bundle includes only the serial stages. Verified archive `762ad1e38c3929f01a5fc557e3a7c122ccc3dc3a03994ee4487fcc920d2269dc`. First new group started 22:56:52 UTC. This is a single download stage with up to 60 separately checkpointed groups. Retain all group identities, checksums and statuses. No interpretation until reconciled.

## Reference organisms

[Source checks](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/panel-design/requests.json) ad41974f-2b99-4161-96b7-0c66e4b6d313. 28 December 23:01 UTC, 29 December in Rome. Four releases confirmed for the comparison, UP000683925 (P. octaurelia), UP000688137 (P. primaurelia), UP001701489 (T. utriculariae) and UP001701514 (T. malaccensis). PF13843 includes reviewed piggyBac-derived proteins but the entry name is Transposase IS4. A single domain cannot identify a cutter. DF003575703.2 is Zator_M.nervosa_67. The InterPro seed and profile requests returned errors. Use a release archive or unambiguously delimited family members and rebuild locally with tested species and close copies excluded. Verified archive `685e7c96c38027024e55fc04fec1ce049f755e94913a3c185def9512b0d8388a`.

## Control releases before scoring

The standard connector did not deliver the large UniProt streams for the comparison relatives within its body timeout. Retain the failed responses. Check the same releases with compressed streams and a longer file transfer limit, plus the reference coding coordinates and 52 mobile-element controls. No scores or target proteins.

## Control genomes and unfiltered profiles

Liatir a9c6062a-dea9-4a64-b2bb-4bdcd6a53621 verified the Pfam 39.0 and Foldseek 11-b853a93 release digests. Both parsers agree on 26, 16, 231, 172, 65 and 12 sequences for PF13843, PF07592, PF18758, PF02735, PF03730 and PF03731. The [unfiltered members](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/unfiltered.tsv) include Paramecium itself. The profiles are not ready for use. Run 96e744fc-abfa-4b42-b267-86d3c16c7c05 verified both genomic and coordinate files against the manifests of the same protein releases.

## Mobile elements for the control panel

The [final reference requests](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/reference-lock/requests.json), Liatir e5f8b2a9-17bc-4ec9-bb46-20f8a352e903, include an eventual successful response for UP001701514 and failed uncompressed transfers for the others. Run 546023ef-f096-46f0-b107-7748692ab71d, bundle 884dd952af4ec9d22ac44bae9270aa3527065885fc4ade24b0025a740a6a0aba, retrieved 51 piggyBac search results and DF003575703.2 with matching lengths and versions. Matching this limited panel cannot exclude other elements.

## First serial model timing

Run db21690d-5547-4653-a61b-faf01c8a404f took 1,258.253 s in the Plugin, including 1,173.378 s in the first reader. Version, coordinates and confidence agreed in the separate reader. From 22:56:52 to 23:18:54 UTC including a verified 69 MiB compressed archive, or about 22 h for 60 groups at the observed rate. Data access only. This exceeds the current lease. Stop between complete archives using the existing fresh-directory guard before group 049. A subsequent lease may use the checked previous group and resume in order at the first missing group. Preserve block and failure conditions.

## Founding DNA and gene eligibility

Run 47f55f47-98b9-4a8a-904c-3b41f2a575f0 checked four comparison files (41,748, 37,792, 22,816 and 22,921 proteins). Each matched its taxon, assembly and unique entry count.

The original detector [found 50 of 58](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/known.json), run 6b36e125-180d-4feb-a02a-8c2683c5eddc. Independent filtering (63d040f3-27be-4a42-94a0-4f0119d442c0) retained 86,013,916 of 116,935,379 assembly bases, 537 candidates and 832 controls. The additional exact check (9c2562e7) stopped before a count because one read name had two sequence fields on the same contig. Retain the failed run and frozen votes. Check whether absent fields or opposite strands explain this, without changing any vote. Any disagreement stops the trial.

Run 1d8e7ab4-d590-4941-8225-5aba89ff2a7c recovered the original 543 and 600 places with exact identity and fragment counts. Run 648f3f58-2aea-49c8-9166-69bf06a617ca verified [2,286 forms](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/inventory.tsv) and gene containment independently. Of 31,582 annotated genes 31,217 had a complete model under this check. There are ten complete genes at ordinary controls (nine eligible) and none inside the candidates. The 230 candidate overlaps with gene boundaries or spans do not qualify. Only four candidate pieces occur in the reference. For the other 539, lack of a model in this assembly says little about their actual content. No complete model matches these inserted sequences in full. Three candidate and 32 ordinary discovery sequences differ from the intact reference piece. Keep the reference spelling when present and flag those differences. Neither a negative expression claim nor an unannotated gene claim is possible. Continue only blinded timing and the independent short RNA question.

## Exact retention and RNA controls

Run e4676205-f21e-4407-b0e9-29bc77114053 verified every original vote from 9c2562e7. Three molecules had both orientations with exactly complementary sequences, none had a missing sequence. No rows were rescored. The 50 original hits correspond to 51 candidate rows. Sixteen passed the strict check, 15 after spacing. The frozen denominator remains 58. This measures retention on one prior sample only.

Liatir b3e3be8e-8a5f-4b23-a550-fc7d0bebb8c4 took 163.418 s. STAR 2.7.11b separated internal, crossing and around-piece synthetic splice controls with 128 of 128 each and no false internal classification. Deposited transcript simulations gave 117, 128 and 128 of 128 in the expected intervals. Bowtie2 2.5.2 with fastp 0.23.4 found 128 of 128 at each artificial end and for each known family. No false end vote. Separate implementations agree. Trial package b1a63e28ce55fe8099ed1af5f7bf9b477eb89336224576298ca27a548966960c. Both real short libraries remain reserved.

## Worm control and small RNA sensitivity

SRR27483171, run cd2d9536-7f14-496c-9e08-fa63ba718802. Of 909 checks on the assembled contigs only one distinguished copies. No contig passed the mask. Zero searchable bases makes this worm uninformative. No false signal. Use the fixed existing rotifer trial only.

Run d5c0583d-10a6-4fdb-992a-e552d1a4c7a6 [sampled](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/short-panel.json) 100 candidate places among 539 technically eligible and 100 ordinary controls among 587. Both volumes had 100 matched controls. Runs 8df73e59-6dfd-42aa-b5e8-39c071b1f43e and 28d6f557-871b-4516-8cb9-50b477f2acc3 recovered the left end, right end and interior at four fragments or more at the 95/100 criterion with independent agreement. Zero false calls in the listed controls. Each simulation includes 204,000 planted reads and retains all generated reads after trimming. The background is DNA drawn outside the masked regions. These error-free simulations cannot establish sensitivity in real RNA, biological abundance or gene activity. Elapsed generation through alignment 33.421 and 48.874 s. Alignment only 495,453 and 544,976 reads/s. Child-process peaks 1,010,964 and 594,880 KiB. Working directories 1,644,639,851 and 2,486,751,474 bytes. Real short libraries unopened. Run e769a90b-0485-4ff8-9f6b-da28874915e7 [masked](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/mask.json) all 1,143 intervals plus flanks for ordinary throughput.

## Measured rotifer sensitivity

On the same fixed prefixes, permissive alignments with independent agreement (2fc1a8cf-458c-48f5-9f53-e07ac3178716) reached intact and joined forms at 20 and 21 places respectively for Blepharisma, 0 and 1 for Tetrahymena and 30 and 5 for Paramecium. These are counts of sites with any such match, not necessarily paired at the same place. None replaces the exact raw results.

At the lower quality-derived substitution rate (0.0284%) the exact method recovered [0/80](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/power-20-low.json), [2/80](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/power-30-low.json) and [6/80](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/power-40-low.json) at 20, 30 and 40 molecules per copy. At 0.2596% all three returned zero ([20](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/power-20-high.json), [30](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/power-30-high.json), [40](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/power-40-high.json)). No false positives. Searchable artificial chromosome and fixed 6% insertion share per copy throughout. Each arm has 40 ordinary differences. These are conditional trials on an ideal assembly, one simulation per arm. There is no powered new pair for C1. The shell's time record omits native processes. Measure them directly against the same material for resource sizing, without changing any result.

Run e4991654-b1fc-4225-8d57-137d3b80a2a3 assigned one protein to each of 39,642 Paramecium and 26,996 Tetrahymena genes. These include 293 and 486 partial annotations. The files retain all entries, including 37,835 and 23,625 genes linked by full sequence to at least one model accession. Distinct model accessions are a separate denominator.

## First masked ordinary timing

SRR27129953, run 3aa7711a-111e-4a06-95f9-ea211a5cf747. The adapter step retained 16,608,740 pairs. STAR mapped 15,053,903 uniquely and 563,902 at multiple places. The full timing was 321.79 s including downloads, the mapping rate 87,779 pairs/s, the largest child 1,880,064 KiB. No per-locus output. These counts include the decoy panel and establish throughput only.

## RNA labels and conditional fragment sensitivity

Run 1186c6ad-c8b7-4e1e-a552-a408fe51509e. Resampling independently classified artificial fragments gave the 95/100 criterion at eight for EU643497.1 and four for EU643498.1 and EU643499.1. Four also sufficed for each synthetic splice class and the two mobile-family labels. No false internal calls. This only resamples measured classifications. It cannot provide a biological detection limit.

The 155 records retain their individual sample aliases, condition strings, submitted titles, collection dates and strain fields. The maximum numbers of candidate sample IDs for identity checks are 4, 53 and 16 for PRJNA680543, PRJNA962496 and PRJNA1142504, respectively. Rob1 has eight flight and eight ground records. Keep all codes separate including hydrated years and the different recovery times. None establishes a contrast matched at the founding DNA sites. Two published short preparations share one archive sample ID. Treat preparation and strain as separate questions.

## Outgroup releases and annotation gap

Source checks 2c86389d-01cf-4b9c-abad-e5cd954b5a62. Neither GCA_025491095.1 nor GCA_019059635.1 supplies a protein file. No organism proteome was listed by UniProt. NCBI Protein returns 25 and 416 records, insufficient for a whole-set comparison. Check deposited author annotations against the assembly and isolate. The direct IFP2 record query returned an error body. Six indexed protein records need resolution.

## Provenance of auxiliary controls

Run 6ea1032c-8e48-4649-8411-68619a0f7605. J04364.2 encodes the 594-residue IFP2 protein AAA87375.2. The same indexed search found the 594-residue structural chain 6X67_C. Check both as a mobile control. DataCite points to [a Brachionus annotation deposit](https://doi.org/10.5281/zenodo.10912388). The Proales query returned no DataCite records. Check the original comparison data and verify the assembly.

## Filtered family membership

Liatir ab5860df-4013-45a4-9f53-7e220f12a507. Excluded three seed members from the test species and five close copies by alignment across the two protein releases. The remaining PF13843, PF18758, PF07592, PF02735, PF03730 and PF03731 alignments have 22, 231, 16, 168, 65 and 12 sequences. The reference model list has six PF13843, three PF18758, six PF07592 and six Ku candidates. These are catalogue links only. The files record the full current-sequence and family seed versions. No search of held-out control genes for scores yet.

Source checks 5382ffcb-74a0-4cdc-8953-3cb1c3f4032f [verified J04364.2 and located author files](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/outgroup-records/requests.json). Check protein translation against the named release and use the exact genomes for the common comparison.

## Blind timing and protein control lock

SRR7962068, run 327ddf09-5c1e-43cb-aff8-6ccfb3ea2cdd [measured](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/blind-old.json) 1,085.65 s including 141.037 s of download, 73.34 s of adapter processing and 871.28 s of mapping. Of 27,296,479 pairs, 25,626,480 survived trimming, 22,822,211 mapped uniquely and 1,005,940 had several placements. Mapping rate 29,412 pairs/s, largest child 1,880,064 KiB. Working disk was 9,300,777,763 bytes versus 6,077,796,207 for SRR27129953. No target counts. End B3 with no eligible annotated candidate gene and zero verified ordinary contrasts. Preserve both short libraries for a separate decision.

Run ecf6c44e-e692-4646-b711-c3b54bcde1dd [verified both external genomes](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/outgroups.json) and translation of J04364.2. Chain 6X67_C differs at three residues and is excluded as an exact structure. Author labels differ from the Brachionus release for all 17,419 tracks. Test the numeric aliases by translating within the deposited genome. Do not equate scaffold order with identity.

Run 7a80b726-fce2-404d-8a88-46a4cbadaf6f fixed the blind key, release identities, two anonymous denominators and input digests. Twenty length controls were identified in Tetrahymena. The Paramecium RefSeq descriptions gave no named length, repair or mobile controls. Keep the zero counts visible. Ku80c, the ordinary moth element and partial annotations remain separate controls.

## Translated controls and raw mapping costs

Run 26a7423b-ecc7-4b3e-a3a5-27711facadb6 verified all 17,419 author proteins by translation on GCA_025491095.1. Compare them as a labelled auxiliary set. Both outgroups also receive the same translated-genome search because no equivalent Proales annotation was available.

Run 29484f00-f519-4377-aab1-6660c4e8f8b4 repeated only the SRR35653256 mapping commands with direct memory accounting. All 1,841,165 reads were processed and mapped totals agreed. Largest single process 16,843,752 KiB during sorting. The original 30.833 Gb trial's measured stage durations imply $1.827 full-server equivalent, about $0.0593 per billion bases at the stated rate. The estimate includes the independent checks and diagnostic interruption. It is not an extra charge. No usable second animal, hence no defined price per usable pair.

## Final anonymous sequence inputs

Liatir 6c5c1720-f458-4a52-9fe2-1c2b704b54d1. Anonymous input manifest SHA-256 1780826e2c87cb1d65019387ce69946f6d6fcd1f6db452954e0183065a00309d. The separate supplement identifies named, length-matched Paramecium proteins by exact UniProt links. Empty RefSeq results remain visible. Release the supplement and final protocol before any sequence comparison.

## Sequence comparisons without ranks

The final controls and inputs were verified on public main at 00:10:28 UTC on 29 December, revision 1a9adc8f. Liatir 168a05b6-2444-4421-8602-788ee888efc8 searched 39,642 and 26,996 control proteins, all four relatives, 17,419 Brachionus models and the two external mobile controls. Run 6c89ad0e-b3a2-4595-a09f-938736f5edc1 recorded same-contig Dfam coverage for all 66,638 rows. In b19d7704-a666-4f06-9a7d-c1e1eee87c7b no translated alignment to either external genome covered 60% of one of the 21 queries in one local alignment at E at most 1e-5. Genomic introns split alignments. This observation does not exclude either protein family or supply a protein rank. Raw tables remain separate from names and scores.

## Control relatives

All-versus-all protein comparisons with DIAMOND 2.1.9 gave the following unique reciprocal pairs after bidirectional coverage checks. These are counts before testing domain order. Each list was reconstructed from raw alignments in an independent reader. No scores or ranks were calculated.

| Relative | Pairs | Liatir run |
| --- | ---: | --- |
| [UP000683925](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/relative-0.json) | 27,901 | d9051002-763e-425b-8380-939fa17528c8 |
| [UP000688137](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/relative-1.json) | 21,846 | 0548e870-3da8-435a-b4e7-ffbc18428ed8 |
| [UP001701489](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/relative-2.json) | 16,172 | 62e37ab6-aac9-49f8-bb40-fbb15f0b6460 |
| [UP001701514](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/relative-3.json) | 17,202 | b643400b-f3a1-4716-a908-484b9d50f3f6 |

## Animal timing and third invoice

The [assembly repeat](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/assembly-time.json) reproduced the full reference digest. Assembly alone took 1,796.016 seconds with a largest process of 19,659,684 KiB. See also the [alignment repeat](../../../showcases/claude-conjectures/pilot/60/other-animals/evidence/map-time.json). The original 30.8329 billion bases required 739.724 seconds to fetch, 2,281 to assemble, 887 for alignment, 104 for the initial screen, 115 for the parallel search, 34 to lock the list and 32.397, 20.189, 30.665 and 30.707 for the old check, exact search, recount and depth mask check. At $1.53867/hour including disk these overlapping-server measurements correspond to $1.82703 standalone ($0.05926 per billion bases). The 73.56% is the eligible fraction of this assembly. The power trials and the specimen screen preclude a usable pair and therefore a per-pair estimate. No new animal was used for discovery.

The [third invoice](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/rental-3.json) covers all three points together. For p3kgke1rdygpoh the provider billed 12,609.548 seconds, including idle time before the automatic stop. The last archive was confirmed off-host on 29 December at 00:23:04 UTC. The connection ended before the cross-run summary could be generated. Preserve the 67 archived transfers and recover the ledger from their original records in Liatir. On 29 December at 11:26 UTC the stopped instance was deleted (204) and a fresh lookup returned 404. There was no persistent disk.

## Verified fifth group

On the two-processor instance 4v0brir2psdz7k a connection loss interrupted the copy channel. The [last group](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/group-005.json) finished at 00:40 UTC. The wrapper stopped before group 006 when the copy acknowledgement did not arrive. The 005 archive was recovered and verified off-host at 11:27:49 UTC on 29 December (SHA-256 030b8d1a46bec58f490eb6dc46b76bc648e72fcd53154f3be4c2c88760484105). Liatir run ccbc85de-b139-4a87-8427-5ad8e72a4f2d succeeded, both readers agreed and the service returned all models. Group 006 was absent. The time waiting for the connection is chargeable. Deletion returned 204 at 11:28:01 UTC and the fresh lookup returned 404.

The planned boundary at 048 is superseded by this verified boundary at 005. The same 61,149 accessions and 7a84fa1f Plugin remain locked. Use the original build and the last checked group, continue from 006, verify each external copy and do not restart on a service limit.

## Off host receipts

29 December 2026. Run f696bb8c-78ba-4055-b7a6-a715a4f1b792, bundle 05ad0aed9e1ed0b866221fb43537b94b1c894653c8c380cefa6b5802414d45f4, on server 2gd2xrq8bb1kao. All 67 archives from rental 3 were rechecked before restoring their records. [50 original Plugin runs](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/runs-3.tsv) include two failures, separate from the source requests recorded elsewhere. [Timing totals](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/receipts.json) preserve unmeasured fields and the individual run equivalents. The animal fallback took 4,274.682 seconds with 26.91 GB of input and up to 53.75 GB of retained intermediate files at a measured step boundary, not a simultaneous server high-water mark. The two masked RNA runs used 9.30 and 6.08 GB at exit and cost $0.4644 and $0.1379 standalone. The simulated short trials used 1.64 and 2.49 GB and took 35.20 and 50.53 seconds including startup ($0.0150 and $0.0216). These prices cannot be added to the invoices.

For the resumed acquisition, RunPod returned the requested cpu5g 2 processors, 8 GB RAM and 30 GB temporary disk in EUR-IS-1 at $0.092 per hour before disk. Start 11:30:05 UTC on 29 December, automatic stop by 15:29:57 UTC on 30 December, allowance $2.70. The build, accession list, 005 archive and index passed all four hashes. The receiver checks the transferred file before the next group. A connection-independent process started at group 006. Neither control organism is listed on the [AlphaFold bulk page](https://www.alphafold.ebi.ac.uk/download). The 1.05-second interval is the published study precaution after the earlier block, not a published provider quota. More processors cannot shorten that interval.

## Local structure coverage rules

Keep [the original score](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#candidate-enzymes). Require completeness of the versioned accession ledger, exact agreement with a released sequence and a reference in every family. The [local search](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#local-shape-search) has no sequence-hit filter. The format check uses a single file against itself. It cannot reveal any family matches or choose the later timing panels.

## Coordinate self check

The first file from 005 produced one alignment against itself. The indexed lengths, reported positions and two confidence sums agree. [Result](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/shape-self.json), [run](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/shape-self.run.json), package 3ea0a3ba0b62625704b2f423d50f3cf3bebe47363bd93f1822b07c3756e2218e, off-host copy 8a005421e67f08258bd8c11500746c3225f9514c3e2b17721f9644c7b246d588. This verifies the release interface. No family comparison or timing panel was opened.

## Blind scoring and recount

The [scorer and independent check](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#anonymous-scoring-and-check) use the previously published snapshots. Count each of 66,638 genes twice for ranking, once per list. The four family totals per gene are checked separately. Compare the two parsers and rank algorithms before joining the control identities. Neither the primary controls nor the labelled comparison groups enter the scoring scripts.

## Recount import

A pre-run inspection found that the [reader](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/verify-grades.py) used re.split without importing re in 6f7f93a2. Restored that import before executing either scorer. No comparison or weight changed.

## Trial decisions for animals and RNA

The [summary](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#what-the-animal-and-rna-trials-can-tell-us) links the ordered specimen decisions, separate controls, unique counts and limits. Mixed sex for SAMEA110398459 does not prove pooling, but it does not verify a single specimen. Neither a per-pair estimate nor a treatment comparison is supported. Consider only the two short-RNA preparations, after a new decision. Their two simulated volumes took under a minute each. Even with reruns of technical controls, setup, transfers and independent processing, allow 1–2 hours on 16 processors with a proposed $2 ceiling including disk. No C study has started.

## First resumed structure group

The [first resumed group](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/group-006.json) starts at 5,248 and ends at 6,272. Run eeea605e-a77c-4ff1-a7b6-3f186efa0536 completed in 1,077.123 seconds. Verified archive 78c0d388dfea0a570512f54c8e50a22104478b4338d97748fb3e09c944eab0d7 at 11:54:20 UTC. The other 54 groups form the remainder of this one acquisition pass. No control ranking yet.

The five comparison scripts in 687c4390 passed Pyflakes 3.2.0 on the instance and packaged as 7e03e433d34543edc0694c1931634027bdb4d3126f466bbddfd74927b11af78f. All seven repository verification checks passed at 11:52:20 UTC. These are preparation checks only.

## Fourth invoice

[RunPod](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/rental-4.json) billed 46,622.437 seconds across 14 hourly windows for 4v0brir2psdz7k at $0.092/hour before disk. The last window includes the deletion. The invoice includes the period after the fifth full batch when the external receiver was disconnected. Through four deleted instances the invoice sum is $12.22569. The fifth instance is billed separately.

## Revised credit authorization

On 29 December the owner extended the initial $20 allowance for A and B to the available prepaid RunPod credit and requested notice if a top-up becomes necessary. No change to scientific scope, service limits, prepublication, hourly notice or independent verification. The first 17 archives, through 016, were checked off-host. Continue acquisition on the current two processors and use a separate 32-processor comparison instance only once the checked inputs are ready. Keep automatic stops and time for copying and deletion.

## Control structure transfer ledger

Through group 060 on 30 December 2026 at 05:00:47 UTC, 61,149 of 61,149 control accessions have a checked receipt and an off-host copy.

[Group records](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/transfer-groups.tsv) give the Liatir run, start and end offsets, unmodified status counts from the two file readers, time spent in the Plugin, the entries digest and SHA-256 of the copy. The timestamp is the first verified external copy in UTC. These are acquisition receipts, not family scores. Group 000 uses the checked prefix. Groups 001 through 005 ran on rental 4, then 006 onward on rental 5. Groups 000 through 044 use the original bundle from 7a84fa1f. Group 045 onward runs on rental 6 with the tested package from 83ba85b2. The first 17 entries were transcribed together. Update this paragraph, the Progress row and project status after every subsequent group, retaining each row in the linked table. Final coverage remains conditional on full reconciliation inside Liatir.

## Transport interruption

Run 8357ef94-ca91-49ac-973d-46a421a26722 timed out connecting in group 045 after 505.07 seconds of total runtime. A numeric HTTP status had shadowed the Python module in the exception handler. RunPod also returned a 502 for a subsequent management read. No HTTP error response from the model service was logged. Group 044 and its predecessors are complete. No later group started. Require the exact preserved failed archive (31c2e2d5261d056bdd4d0b8a8fa99c6bdd56c512d2d971af531f399ae3eb6ae4), both readers and an offline timeout test before continuing from the first unread file on the same instance. Separate the continuation from the original output. No automatic retries or skipped models.

## Verified partial group

On 30 December the off-host copy channel repeatedly lost connections even for ordinary SSH management and copying the failed archive. The saved 38,519,815 bytes were reconstructed from verified byte ranges and the entire digest matched at 00:19:47 UTC. The [offline replay](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/resume-check.json) on the original instance, 821abae8-feb6-482f-bbe2-85b259589e23, with bundle 9390e4e906c438da35f5fcfad5230e70b190e716092b7d0b24f331139af97873, verified all 429 contiguous responses with both readers. A forced local timeout saved an interrupted record and blocked advancement. The count 429 is a file count. No HTTP 429 or other service block was returned on that attempt. Archive 5d48fb20ecef2e8bac77788e794aa96a1cb45a56440df391152376ca6214ca1e includes the tested bundle. Verified all local archives again before deletion at 00:21:49 UTC (204, fresh lookup 404).

The original instance could no longer support reliable external copies. After the same-instance offline check, restore the exact checkpoint on a new two-processor instance in EU-RO-1. Retain the tested package and the original archive. No network request was retried before this decision. Keep the 1.05-second minimum, all missing cases and the existing service stop. No incomplete group can be treated as complete.

## Control transfer restored in Romania

Rental yohgysxho0znuy, EU-RO-1, Secure cpu5g 2 processors, 8 GB RAM and 30 GB temporary disk only. Created at 00:22:45 UTC with automatic stop at 09:12:40 UTC. Price $0.092/hour plus disk, maximum estimated $0.85. The original Liatir 1.2.0 binary, 044 checkpoint, interrupted 045 archive, regression archive and accession file passed checksums on restoration. The [continuation](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/serial.sh) started at 00:25:51 UTC in a separate directory, using the regression-tested package from 83ba85b2. The failed archive retains its original name. Use fixed-045 for the recovered group and preserve the original ordinal and offset.

## Restored transfer completed

[Group 045](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/group-045.json) preserved the 429 prior files, requested the remaining 595 in order and matched all 1,024. Run bde7ec81-b404-412b-9c11-3536c32f6251 (629.492 seconds). Verified archive 915df5c6390d5cb5e6e262e2f7db3bb69480a8a134e7e81401a6bad69dd82abc at 00:36:30 UTC. Resume at 046 automatically after both checks.

## All control model groups copied

[Invoice five](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/rental-5.json) includes the timeout, copy and offline regression test. The 46,303.751 seconds cost $1.23679. The combined amount through rental 5 is $13.46248. Group 060 returned 605 exact matches and ended at 05:00:48 UTC. On rental 6 every archive passed a second off-host digest check before the deletion at 05:01:23 UTC (204, fresh lookup 404). No persistent disk. The [ledger](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/transfer-groups.tsv) now covers all 61 groups, offsets 0 through 61,149 exclusive. This ends acquisition. Reconcile all entries and run the blinded comparison before interpreting any ranks.

## Comparison server

RunPod returned cvkfj33bygwaog, Secure EU-RO-1, cpu3g, 32 processors and 128 GB RAM. This class supplies the required width and memory in the data centre with a working transfer channel. Created at 05:02:12 UTC on 30 December with automatic stop at 08:32:06. Price $1.28/hour plus up to about $0.0445/hour for 320 GB temporary disk, estimated ceiling $4.64. No persistent disk. Use 687c4390 for the comparison, the same package lock as the transfer, and verify all [input groups](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/transfer-groups.tsv) before use.

## Restored comparison build

Verified Liatir 1.2.0, Node 22.14.0, HMMER 3.4, Python 3.12.3 and Biopython 1.83 with the original package lock. The execution build of 687c4390 is ccfdd8a0304cac8c68b8e4064252314700003f3d10b06ff9637c44375f45c294. The earlier preparation build was separate. Use the same execution bundle across anonymous stages and retain it off-host (archive fc132024c8a64a093e624e44988dfc1612df71109925ee7fe1b893b9b89dc64f). Independently [compare restored files](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/audit-ledger.py) to the published run ledger, model choices and six catalogue totals before the family comparison.

## Control coordinates verified

[Group reconciliation](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/completed-groups.json) b65fbaf9-2161-4097-8ea0-65e97b14ff23, [second implementation](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/group-audit.json) e4ed5250-37e8-4545-9daf-7e762c77b02d. Both agree that 61,149 versioned files cover 61,460 genes in the controls, because some genes encode identical sequences. The 61 completed jobs took 64,470.101 Plugin seconds excluding the original prefix request, failed attempt, external copying and idle time. The Windows export of the two published metadata files was converted back to the repository LF endings and both SHA-256 values matched before processing. All [21 reference files](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/references.json) match the frozen sequences. In [Paramecium and Tetrahymena](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/forming.json), respectively, 17,898 and 10,115 models reach whole-chain mean 70. There are 19,937 and 13,510 weaker models and 1,807 and 3,371 missing. Search every available model, including weak models. No unmodelled gene is dropped.

The [two timing panels](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/time-controls.json) were fixed before any shape score. Their digest is b159adea219b474b4515025341a04c4a9e3345372a372e682c4f4615ef2d4761. The independent catalogue check reproduces 13,153 missing links out of 326,217 entries in the six bdelloid sets. This does not estimate alignment quality or a seventh complete proteome.

## Whole control structure search

After publication of 2f7d75f1, Liatir run `0957b73b-c434-4576-a453-16f29239a10d` checked the Foldseek indices and searched 61,460 anonymous structures against 21 references. The 1,719 raw alignments in [the export](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/shapes-raw.tsv) precede the frozen score filters. [Normalized alignments](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/matches.tsv) are also preserved. Indexing and comparison took 31.18 s through Liatir including startup, with 6.871 s for search, 390,144 KiB peak child memory and 212,744,520 bytes on disk for this stage. The archive was verified outside RunPod.

## Anonymous control scores

Liatir run `dd0ef825-aaa2-4507-9543-53f7dc8990b4` completed in 31.13 s with 9,891,570 bytes in the scoring directory. [Input and output digests](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/grading.json) bind both rankings, the family components and outgroup checks to the saved inputs. All 66,638 genes entered the anonymous lists. The archive was copied and verified before the independent reconstruction.

## Independent scoring check

Liatir run `6ef92c63-4b2e-4c4d-9a4e-a36f62908d66` took 31.19 s. The [independent reconstruction](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/verify-grades.json) agrees on all 266,552 family records, 133,276 scores and their positions, including all 61,460 available models, 1,719 reported alignments and the external checks. Its source hash matches the original sealed receipt. A verified archive is off the server.

## Control ranking outcome

The [release](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/reveal.json) in Liatir run `4113f14a-b549-4dfb-b840-8cca04c2eefd` after 21fa8636 took 31.12 s. Both independent comparisons and the final count of equal or better scores agree. No weights or thresholds changed.

| Held out | Released sequence | List | Score | Worst rank / genes | Tied including control | Model |
| --- | --- | --- | ---: | --- | ---: | --- |
| PiggyMac | XP_001449211.1 | cutter | 7 | 1 / 39,642 | 1 | missing |
| Tpb1 | XP_012654321.1 | cutter | 7 | 1 / 26,996 | 1 | low |
| Tpb2 | XP_001030237.2 | cutter | 5 | 2 / 26,996 | 1 | low |
| Ku80c | XP_001426860.1 | repair | 6 | 5 / 39,642 | 4 | confident |

All three cutters passed on their PF13843 sequence features, with conservation in both relatives adding two points for PiggyMac and Tpb1. The released Tpb1 is shorter than the reported protein. No shape point contributed to any of these three. Ku80c earned shape points in the separate list. [All 61 positive entries](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/positive.tsv) include one other top-five cutter, XP_012653408.1 at rank 3 on shape alone (PF07592), and seven other top-five repair entries. These are competing leads of unknown relevance. None of the [matched, partial or mobile secondary controls](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/checks.tsv) scored as cutters. One designated ordinary repair control entered the repair top five.

[External comparisons](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/outgroup-checks.json) show why this is a limited test. The complete mobile element control matched PF13843, its truncated copy did not. Seven PF13843 and two PF02735 matches occurred among 17,419 author translations in Brachionus. Both separately translated assemblies returned zero at the fixed contig cutoffs. The searches differ in sensitivity and inputs. A family match alone cannot distinguish a mobile element from a host enzyme. Validation on these two ciliates says little about distant families or the value of shapes alone. Proceed to both fixed timing panels. No bdelloid was ranked.

## Timing protocol after passing controls

Use the identical 100 plus 100 accessions published before anonymous scoring. No control is selected by rank. Time one stream at a time to respect the source limit, verify every linked response and independently reconstruct coverage. Exclude these panels from any future inference.

## Timing with confident models

Published 2866498c at 05:16:14 UTC before starting Liatir run `ca0add5f-f47a-41bd-bf1b-7eea17313fd4` at 05:16:54 UTC. The bundle hash is `e8dab6ab8dd6974dbad104f9f45c09e24b021707e9898f0ebcaf170747b1bb7a`. [Result](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/time-existing.json) and [request evidence](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/time-existing-requests.json) show 100 of 100 exact models, no exclusions or failures and 29,345,876 bytes downloaded. Retrieval took 105.010 s, profile search 0.019 s and structure comparison including database creation 0.408 s. The peak reported process size was 141,116 KiB. Final stage footprint 46,638,262 bytes. The entire Liatir run with independent recount took 107.70 s, around $0.040 at the reserved hourly rate with disk. The server bill also includes setup, transfer and cleanup. The signed-off copy is stored outside RunPod.

## Timing with missing and weak models

Liatir run `e1ebd413-3d66-4f6b-9c6c-05e85676910a` used the same bundle as the first panel. [Result](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/time-mixed.json) and [request evidence](../../../showcases/claude-conjectures/pilot/60/candidate-enzymes/evidence/time-mixed-requests.json) show 100 sequence queries and 50 structural queries. All 50 requests returned exact files, with 15,944,638 bytes downloaded. The remaining 50 proteins had no link. All 50 structures were searchable, none had a whole-model mean of 70. This does not exclude useful local regions. Retrieval took 52.505 s, profile search 0.023 s and structural comparison 0.392 s. Peak reported process size 141,756 KiB. Final stage footprint 29,806,518 bytes. The entire Liatir run including an independent check took 55.03 s, around $0.020 at the reserved hourly rate with disk. Both 100-protein panels remain excluded from inference.

## Comparison server removed

Rechecked all eleven off-host archives from rental 7. These include the Liatir bundles, logs, manifests, anonymous scores, query and reference indices, raw alignments, reference files and both timing runs. Final archive `1656dc633d4ec1f5825acce24b116835f896917be31e3832ead44a888fdc228b` was acknowledged at 05:20:18 UTC. Deleted `cvkfj33bygwaog` at 05:20:23 UTC, status 204 then 404 by identifier. No mounted persistent volume. Stopped the archive receiver. Matched and removed the study key pair and isolated host file, verified absence of all three. The complete Pod list, including cluster members, returned only the seven pre-existing stopped CellGemma Pods. No study machines remain. RunPod had not posted the last interval at deletion. Do not book a zero from an empty statement. Repository verification `2026-12-30T05-16-23-141Z` passed all seven suites.

## Options after the three trials

The first checks cost $14.31. The small RNA study was the only follow-up approved and cost $0.20. No further spending is approved. See the [earlier tests](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#what-the-animal-and-rna-trials-can-tell-us) and the [enzyme comparison](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#what-the-enzyme-controls-found).

| Question | What the first checks mean | Time | Spending limit |
| --- | --- | --- | ---: |
| Do other animals show this pattern? | We found no suitable pair of animals. Even in the best trial we recovered only six of 80 hidden examples. We could easily miss a real signal. | Stop | $0 |
| Which proteins might cut the DNA? | We found all three known examples in other organisms. They belong to the same family. We do not know how well the method works on other families. | 4–6 days | $32 proposed |
| Should we estimate missing protein shapes? | A separate trial could cover up to 100 proteins. We have no measured time for it. | 2–6 hours | $4 proposed |
| Are genes inside the pieces active? | No complete gene in the available map met our rules. Most of the pieces are missing from that map. | Stop | $0 |
| Do small RNA molecules gather at the pieces? | No clear excess appeared at the edges or inside the pieces. Both files carry the same sample code. Independent samples are needed. | 15 minutes on the server | $0.20 spent, $2 ceiling |

**What the small RNA result means.** A few pieces carried many signals. When we compared similar stretches of DNA one pair at a time, the pieces showed no consistent excess. The high counts on mobile DNA give another reason to be cautious. The test with perfect copies cannot tell us how much signal we might miss in living animals.

### Technical basis for the estimates

RunPod prices were checked on 30 December 2026. The estimates include setup and removal. Recheck stock and rates before each rental.

**Small RNA.** The two files were SRR3185495 and SRR3187155. Initial eligibility covered 539 candidates and 587 ordinary sites. Two additional ordinary sites lacked enough readable positions. The [published analysis](../../../showcases/claude-conjectures/pilot/60/small-rna/README.md#result-on-30-december-2026) compared 327 pairs. Both simulations had recovered four planted fragments at least 95 times in 100 trials, with no sequencing errors. The two real libraries had 8.63 and 13.15 million reads. The short RNA allocation was 1–2 hours on 16 processors with 240 GB temporary disk at about $0.769/hour, capped at $2.

**Why C2 takes longer than the original illustration.** Both timing panels project 91.319 hours of serial retrieval alone at one file per catalogue link. The completed A2 groups themselves took 64,470.101 s of Plugin time, before failed attempts and transfer overhead. The 313,064 links exclude A. vaga. Its additional 31,582 genes have unknown coverage. Alias resolution, model validity, file sizes and access limits can change the total. Before committing to individual requests, prefer a verified official bulk release if it covers the exact versions. More processors cannot shorten an external service interval. Never increase request pressure after a refusal.

For the individual-file route allow at most 120 hours on two cpu5g processors with 30 GB temporary disk at about $0.0962/hour, exporting and verifying each group in turn. Use a separate comparison window of up to 12 hours on 32 cpu5g processors and 480 GB temporary disk at about $1.539/hour. Include setup, staged restoration, sequence and local structure search, repeat and conservation checks, independent verification and cleanup under the combined $32 stop. The download projection of 92–100 GB excludes A. vaga and comes from deliberately selected panels. It is not a storage guarantee. Reassess storage and the available credit before any approval. Publish exact targets, coverage requirements and controls first.

The optional quote uses one secure NVIDIA A40 at $0.59/hour plus 100 GB temporary disk, approximately $0.604/hour in total. Pin [ESMFold v1 at 75a3841ee059df2bf4d56688166c8fb459ddd97a](https://huggingface.co/biohub/esmfold_v1/commit/75a3841ee059df2bf4d56688166c8fb459ddd97a) inside Liatir on RunPod. Freeze a list of up to 100 unlinked proteins before scoring. Stop at six hours including setup and deletion even if incomplete. Report failures and keep these predictions separate unless comparability is established in advance. No model was installed or run. Defer this option.

## Close of controls and timing

30 December 2026. [All seven rentals](../../../showcases/claude-conjectures/pilot/60/follow-up/README.md#final-a-and-b-bill) total $14.311930. The last two were $0.446683 and $0.402763. Setup, interruptions and failures count in full even where the work was repeated. The final complete list at 06:25 UTC excluded every study identifier. The seven original stopped Pods were untouched. No temporary disks or keys remain.

No animal pair passed the specimen and power checks. The original ten species cannot be named from the surviving information. All three ciliate cutters passed independently, without a shape contribution. No complete annotated gene and no verified ordinary contrast qualified. Short-RNA sensitivity was measured on artificial data only. No bdelloid ranking, new prediction or target RNA count was made. See [the decision table](#options-after-the-three-trials) before any new work.

## Small RNA scope

The owner authorized only the two previously reserved short-RNA files. The [original paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4858778/) reports two indexed wild-type preparations. The public [sample register](../../../showcases/claude-conjectures/pilot/60/segment-rna/evidence/conditions.tsv) gives one submitted name and BioSample for both, with no strain field that connects the material to the founding animal. Treat them as two observations from one source. No independent replication or exact match to the DNA line can be claimed. The maximum possible conclusion is a descriptive lead. Keep gene activity, treatment comparisons, other species, enzyme ranking and predictions closed.

## Small RNA comparison rules

Two archive descriptions identify 8,632,279 and 13,152,441 reads of 50 letters. Their [ENA record](../../../showcases/claude-conjectures/pilot/60/follow-up/evidence/catalogue/sources.tsv) was retrieved on 27 December. The protocol checks both files against the genome, both forms, food and microbial controls and mobile DNA. It separates repeated matches, ordinary variation and adjacent DNA, sets thresholds before any measurements and requires independent verification. Publish the exact DNA lists and Plugin fingerprint before the deciding step.

## Small RNA implementation

The [Plugin](../../../showcases/claude-conjectures/pilot/60/small-rna/src/index.js) separates the DNA comparison, dry run, two independent library workspaces and agreement. The two paths count from windows and read patterns respectively. Local checks covered syntax only. Structural, numerical and synthetic checks run inside Liatir. Stop before archive access if the fixed DNA, eligibility, artificial checks or package receipts disagree.

## Temporary small RNA server

The live balance covered the approved $2. RunPod returned `w9lq76mqom85bg` in EUR-IS-1 at 13:04:13 UTC, secure cpu5g with 16 processors, 64 GB memory, 240 GB temporary disk only and automatic stop at 15:04:07 UTC. Hourly price $0.736 plus about $0.03334 for the disk, a two-hour allowance of about $1.54. The name, image, ports, launch command, rate and empty mount list were read back. The seven stopped CellGemma instances are outside this work.

## Small RNA package

The 60 Small RNA Plugin built at b4566b7d with SHA-256 `508eb19694f76b4e13deb3a2eb333e63fef4c1c0427b6c4349b00a6ac80e567a` on Ubuntu 24.04.5. Restored the verified package lock and the exact annotation and artificial control archives. Build, package versions and logs copied off-host and verified at 13:06:47 UTC as 81d50998e66288abbabe246a85c7ae26e1b1f578346831544a772b951520cca3. Liatir 1.2.0, Node 22.14.0, Python 3.12.3, Biopython 1.83, pysam 0.22.0, pyahocorasick 1.4.1 and SciPy 1.11.4. All seven repository verification suites passed, run 2026-12-30T13-04-19-166Z.

## Input line endings

Run 96c79d64-829b-469c-b98f-ecb893e91984 stopped on the checksum for the two-row input manifest before any RNA request. A Windows export added a carriage return to each of three lines. The 368-byte file and failed run were copied and verified as f35b6fbf221804353281eafafaa4b526e9ef1c96babe07e46db127180ca5955a. Removing exactly these three bytes restored the committed 365-byte file, SHA-256 bd96fc31a516ba78773444de4ff6b3511ea88758c4bdd2b8794462d9ac5e94d5. Keep the failed directory. Use a fresh scratch root at /data/lf and the exact same Plugin for the DNA run. The setup script now explicitly checks the normalized bytes.

## DNA lists before small RNA

The DNA-only run 13739ebe-2816-434d-9a6e-6195cdbca2b8 took 73.48 s and its [manifest](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/lock.json) was independently checked. Verified archive c4e7ca8e1edc8a69d4e11b488fabc5a858c70ee43a706bd1113a7a5961805383. Both pairs and exclusions are fixed before access to either sample.

## Artificial small RNA control

Liatir ff329b1d-ab7e-4ff3-9606-23f4ccbaeb84 took 31.04 s with the frozen package. The [dry run](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/dry.json) recovered the expected signals at both ends, inside and next to the piece. Verified archive a596b7bae70c99d9289e07744033887560a94546d2d8f874eefd20380febcc8a. Publish the exact [rules, inputs, list and checks](../../../showcases/claude-conjectures/pilot/60/small-rna/README.md#frozen-before-the-two-libraries). Only then run the two approved libraries.

## Public release for small RNA

On 30 December 2026 at 13:10:36.469 UTC `git ls-remote origin refs/heads/main` returned `64305fe97c5e1322812bf054245884363aa66c85`. The archived inputs and [predeclared controls](../../../showcases/claude-conjectures/pilot/60/small-rna/README.md#frozen-before-the-two-libraries) were still separate from the two reserved sequencing files at that point.

## Small RNA transport stop

The package from b4566b7d passed its digest check. Liatir runs 072f4449-f5e2-4781-91f0-0ec944b6c2a6 and 49a63a54-f139-4c3c-b557-94704a15fdec failed on an unavailable HTTPS connection to ftp.sra.ebi.ac.uk. No file was created, verified or opened. The two failure archives were verified off-host (34f3415d65449a2787510d6c7ab54e3f99b9b7572e25b379b21f938a6b41152f and 9e8279b9a47f253429ea575e3f0ad9fe8d3538927ea224eb4286ce713c0ed54b). Use the allowed transport retry in a fresh directory. Reuse the archived ENA mirror connector, unchanged list and hashes, rerun both non-study controls and publish the new package digest before obtaining any RNA.

## Small RNA transfer package

The 5b67e595 bundle is `a159f2d52520b10a347ad17975cb6ad7aa4e3bc5671c8fed854efac6b7f94241`. The actual source difference on the server is the import, transfer call and its record. All subsequent digest guards, trimming, scoring, tests and input identities are unchanged. The run uses /data/mirror for fresh Liatir workspaces with the original normalized input table and retained reference archives.

## Identical controls on the transfer build

Public main contained 5099c3dbc592092e80f24b60715585efe18671a7 at 13:13:00.604 UTC. Runs 3682dc52-6e2c-4822-8a00-189dbc9deaf9 and 9857c4d2-8e76-4b69-a413-b07461658812 took 73.54 and 30.92 s. Both [receipts](../../../showcases/claude-conjectures/pilot/60/small-rna/README.md#transport-correction-before-any-study-reads) were byte-identical. Verified external archives f6459c30a2a8008b151a15b7a37d8da74b2985d667de8ed15d2201da575a3788 and 311da9bdcd0d3a23e3c18f7ef625f2484da1857965e0fddbd53002375fd14c73. All seven verification suites passed again.

## First small RNA file

After public main 0535d4479bba8308b47e6cf8e6eb8a0351cf6d59 was verified at 13:15:32 UTC, Liatir 9e928c0f-6bf1-40f7-a89d-15c64944018d began at 13:15:37 UTC. [Transfer](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/first-transfer.json) took 33.302 s, the full run 104.48 s. [Two counters](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/first.json) agree on 5,255,915 retained out of 8,632,279 reads. Across all classes including mobile controls 107,648 reads had a unique placement. Excluded 165 candidate-matching reads with multiple placements. [Counts by location](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/first-counts.tsv) include zeros. Verified external archive c03588bb7b9bf36517662fa30911837b056c2b03696deac9a574f8abd250552b.

## Second small RNA file

Liatir d28f8fd6-b3f8-450d-9c69-215285f5b530 began at 13:15:39 UTC in a separate workspace. [Transfer](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/second-transfer.json) took 31.684 s and the full run 126.50 s. [Two counters](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/second.json) agree on 8,751,476 retained out of 13,152,441 reads, with the same adapter prefix as the first library. Across all classes including mobile controls 168,991 reads had a unique placement. Excluded 194 candidate-matching reads with multiple placements. [Counts by location](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/second-counts.tsv) include zeros. Verified external archive 51b63217c9ccca72581254cf691986e660f773aa3fa1428827d7dd0f5abcaf80.

## Small RNA outcome

The [two-file comparison](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/agreement.json) ran inside Liatir as d7bbab86-e52a-4813-bb24-a75fa573090b after both counters agreed. Total time 31.02 s. External copy a60667d10a1f34ca88b0f0d78f4b9d8287d4b03ac8b33f08df2ac7ecfc23b103. Of 327 comparable pairs, one left edge and two right edges showed support in both files, versus one and five among ordinary sites. Interiors showed support in 15 versus 19. None of the twelve comparisons cleared the predeclared correction. Single-site matches cannot identify the cause. The [full record](../../../showcases/claude-conjectures/pilot/60/small-rna/README.md#result-on-30-december-2026) includes exposures, strand, mobile DNA, repeated placements and unpaired sites. Keep the question open pending independent material from the same DNA line.

## Small RNA server removal

On 30 December 2026 both copies of all eleven archives passed their checksums, including the three failed attempts, both builds, the input checks, the final counts and their logs. The original source files are identified by their ENA paths, sizes and digests. The name, 16 processors, 240 GB disposable disk and empty persistent mount list were read back for `w9lq76mqom85bg`. Deletion at 13:19:29 UTC returned 204. A fresh lookup returned 404 and the full list contained only the seven untouched, stopped CellGemma instances. The temporary key pair and isolated host record were removed and verified absent. The billing window was still empty at deletion.

## Small RNA final bill

The [RunPod charge](../../../showcases/claude-conjectures/pilot/60/small-rna/evidence/bill.json) read at 14:24 UTC for `w9lq76mqom85bg` covered 916.079 seconds. Compute cost $0.187287 and disk $0.008333, totaling $0.195621 from the unrounded amounts. The [earlier controls](#close-of-controls-and-timing) and this follow-up cost $14.51 combined. A complete list contained only the seven untouched, stopped CellGemma instances. Both software verification and the scientific checks passed. The biological question remains unresolved.
