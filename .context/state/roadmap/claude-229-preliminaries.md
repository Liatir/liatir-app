# Conjecture 229 · Preliminary research plan

**Completed 19 December 2026 on explicit owner authorization.** All five preliminary stages and 15 items have a dated evidence link. [Read the decision record](../../history/claude-229-preliminary-review.md). The recommendation is to narrow the investigation. No pilot, sequence acquisition or deployment is authorized. This live gate stays at its original path for the archived references.

**Question for this phase.** Can publicly available evidence distinguish an overlooked BRCA1 gene from physical loss of the gene in each of three frog groups? BRCA1 helps repair damaged DNA. A search can miss an intact gene if the sequence is incomplete or has changed substantially.

**Reason to start here.** One verified intact copy could overturn a claim of universal absence in its group. Establishing loss takes much stronger evidence. Independent samples, especially in Europe, determine what the study can say. Additional computing power cannot replace them.

[Research roadmap](claude-conjectures.md) · [Evidence standards](../../decisions/conjecture-evidence.md) · [Dated review and full records](../../history/claude-conjectures-2026-12-19/README.md)

## Starting evidence

| What was recorded by 19 December | What remains open |
| --- | --- |
| The [catalog review](../../history/claude-conjectures-2026-12-19/report/assessment.md) screened 270 entries. #229 scored 82.5/100 for overall feasibility and ranked first at 87.5 when novelty carried 35% of the weight. The owner selected it for planning. | Scores express priorities. The first literature search found no completed independent resolution of #229. That limited search cannot establish priority. |
| [Anthropic v2](https://conjectures.claude.com/data/c/229/v2/page.json) reported no BRCA1 signal in 84 RNA runs versus detection in nine of nine comparison runs. It also searched genomes and proteins and examined BARD1, a partner of BRCA1. | RNA measures gene activity. Silence in sampled tissues cannot establish a deletion. These are source claims. Liatir has analyzed no frog sequences. |
| The [input register](../../history/claude-conjectures-2026-12-19/datasets/brca1-inputs.csv) has 146 identifiers. The source accounts for 140, including three expanded from a range. Three further records are leads and three are technical comparisons. | Files, projects and genomes can refer to the same animal. No additional animal has yet qualified for independent validation. |

The [sample notes](../../history/claude-conjectures-2026-12-19/datasets/manifest.md#frogs) identify the first checks for each group.

| Group | Lead or exclusion | Check before counting an animal |
| --- | --- | --- |
| American spadefoots | SRR36744732 and SRR36744733 share SAMN53833624. | Count at most one animal. Check the older *Spea multiplicata* draft, duplicate files and source projects. |
| European spadefoots | GCA_036172575 and GCA_036172585 share SAMN39244120 with a source genome. | Treat both as alternate reconstructions. Prioritize a separately collected *Pelobates* specimen. |
| Mustache toads and relatives | SRR13345317 is short-fragment DNA from *Leptobrachium liui*. GCA_018994145.1 shares a project with source RNA. | Short fragments may reveal an intact sequence but cannot alone prove a deletion. Keep the shared project for technical comparison. |

## Completed preliminary review

### 1. Fix the question and search boundary

- [x] Record the start date, search cutoff, species and synonyms, inclusion rules and the [versioned source fingerprint](../../history/claude-conjectures-2026-12-19/datasets/catalog.csv) for #229. Preserve any later source revision separately. **19 Dec 2026** · [Scope](../../../showcases/claude-conjectures/report/229-scope.md) records the dated frame, aliases and exact v2 match.
- [x] Define the individual animal as the sampling unit. Keep separate tables for original evidence, method development, controls withheld from development and candidate independent tests. Reserve an unresolved category for missing provenance. **19 Dec 2026** · [Animal-level rules](../../../showcases/claude-conjectures/report/229-scope.md) applied to separate register, development, withheld and challenge tables in [the inventory](../../../showcases/claude-conjectures/datasets/229/). Unresolved records excluded.
- [x] Check actual access and coverage of the three requested research connections. None was confirmed at the last check. Record the route used for each search. If access is unavailable, use the public archive interfaces and document gaps. **19 Dec 2026** · [Access audit](../../../showcases/claude-conjectures/report/229-scope.md#access-audit) found all three listed, none installed. Direct archive metadata requests succeeded.

**Delivered** · [Scope](../../../showcases/claude-conjectures/report/229-scope.md) and [search log](../../../showcases/claude-conjectures/validation/229/README.md). Inclusion rules are independent of new biological outcomes.

### 2. Establish what other researchers already know

- [x] Use Life Sciences Literature where available. Search PubMed, Europe PMC, preprints, citing papers, supplementary material and public analysis repositories. Follow the [starting papers and search terms](../../history/claude-conjectures-2026-12-19/brca1-study.md). Search by species alone as well as by gene and conjecture number. **19 Dec 2026** · [Dated search counts](../../../showcases/claude-conjectures/validation/229/searches.csv) cover PubMed, Europe PMC, preprints, citation chains, repositories, archive DOIs and species-only searches. See [supplement limits](../../../showcases/claude-conjectures/report/229-literature.md#screening-limits).
- [x] For each search record the exact query, date, archive, number screened and inclusion or exclusion reasons. For each eligible study record a permanent link, specimen, method, supporting or contradictory finding, overlap and limitations. **19 Dec 2026** · [Evidence table](../../../showcases/claude-conjectures/report/229-literature.md#evidence-table) and [retrieval audit](../../../showcases/claude-conjectures/validation/229/README.md) link queries, title dispositions, authors, permanent identifiers and access failures.
- [x] Separate reused data from newly collected material. If prior work resolves a group, state what contribution remains possible. Preserve negative results and inaccessible articles as distinct categories. **19 Dec 2026** · [Investigation and overlap check](../../../showcases/claude-conjectures/report/229-literature.md#competing-investigation) identifies Jain v1.0, corrected controls, two reused genomes, 42 RNA links and two conflicting archive links. No group independently resolved.

**Deliverable** — an evidence table and one unresolved question per group, or a documented reason to close that question.

### 3. Reconcile specimens and find independent material

- [x] Use Life Sciences Databases where available. Cross-check NCBI Datasets, BioSample, the Sequence Read Archive and the European Nucleotide Archive. Expand PRJNA1570421 and PRJNA1229466. Resolve possible duplicate runs SRR6265740 and SRR8991300. **19 Dec 2026** · [Project expansion](../../../showcases/claude-conjectures/datasets/229/project-runs.csv) gives 6 and 62 runs, five named. [Archive metadata](../../../showcases/claude-conjectures/datasets/229/runs.csv) confirm both hashes match for the questioned RNA pair. Count once pending file checks.
- [x] Trace every identifier to project, animal, species, laboratory, tissue, sequencing method, file version, aliases, reuse rights, advertised bytes and published checksum. Record missing fields explicitly. Keep any identity check requiring sequence content pending. **19 Dec 2026** · [All 146 dispositions](../../../showcases/claude-conjectures/datasets/229/register.csv) join the [file and specimen tables](../../../showcases/claude-conjectures/datasets/229/README.md). Archive sizes and checksums recorded, missing identifiers explicit. Rights and sequence identity remain conditional.
- [x] Search beyond the original records, starting with Europe. Classify each animal as source, technical comparison, control, candidate for independent testing or unresolved. Keep ambiguous overlap out of the independent count. Count distinct animals, species and evolutionary branches separately. **19 Dec 2026** · [Donor ledger](../../../showcases/claude-conjectures/datasets/229/README.md#donors-and-alternatives) separates one European short-read lead, one American long-read lead and four provisional Asian links including CNGB. Zero independently qualified donors or branches.

**Deliverable** — a reconciled register and a count by group showing exclusions, unresolved identities, available long DNA fragments and missing evidence. Every starting record must have a disposition. Keep all new biological outcomes unopened.

### 4. Assess whether a fair test is possible

- [x] Use Life Sciences NGS Analysis, if available, to review sequencing requirements on paper. Map each source claim to required files and missing settings. Cover the two RNA batches of 48 and 36 runs, genome and protein searches, and the BARD1 comparison. **19 Dec 2026** · [Reconstruction map](../../../showcases/claude-conjectures/report/229-feasibility.md#reconstruction-map) covers both RNA batches, genomes, proteins, BARD1 and missing settings. No exact replay claimed.
- [x] Check availability of the validation material in the [draft protocol](../../history/claude-conjectures-2026-12-19/protocol.md#frogs). It proposes recovering BRCA1 in at least 19 of 20 known positives withheld from development, with no false loss in controls containing artificial sequence gaps. Record shortages without relaxing criteria. **19 Dec 2026** · [Qualification audit](../../../showcases/claude-conjectures/report/229-feasibility.md#controls-before-interpretation) found 37 leads, zero certified positives or blind gap controls. Both thresholds preserved.
- [x] Draft a specimen-level decision table for intact, disrupted, supported loss and unresolved. Require evidence spanning the missing region and a genome-wide search for an intact copy before calling loss. Keep claims about a whole lineage conditional on two species and a related species retaining the gene. **19 Dec 2026** · [Four specimen outcomes](../../../showcases/claude-conjectures/report/229-feasibility.md#specimen-decisions) require junction support and whole-genome exclusion for loss. Branch rule retained.
- [x] From archive sizes, estimate download and temporary storage separately. Propose a local Liatir comparison of one known positive and one source animal. Specify limits for time, processor use, memory and disk and list tools Liatir cannot run directly. Leave unmeasured values explicit. **19 Dec 2026** · [Proposed pilot](../../../showcases/claude-conjectures/report/229-feasibility.md#bounded-pilot-for-a-later-decision) lists source accessions, MD5 values, byte totals, separate scratch, tool gaps and hard limits. No pilot started.

**Deliverable** — a feasibility table per group, a list of missing controls and a bounded pilot proposal. The [execution review](../../history/claude-conjectures-2026-12-19/report/execution.md) describes desktop, remote and command-line limits. Its USD 9.16–36.64 estimate covers four genomes and selected checks only. Preliminary cloud spending is zero. No graphics processor or AI Model is required here.

### 5. Return a decision and stop

- [x] Submit the search log, evidence table, reconciled register, exclusions, per-group feasibility and proposed pilot limits for owner review. Record the actual evidence and date for each completed item in the live roadmap. Keep the archived review unchanged. **19 Dec 2026** · [Decision record and package](../../history/claude-229-preliminary-review.md) submitted for owner review with search, evidence, inventory, exclusions, limits and competing work. Earlier review preserved. Stop before pilot.
- [x] Recommend one action per group using the rules below. State the strongest claim possible and what evidence would change it. **19 Dec 2026** · [Group decisions](../../../showcases/claude-conjectures/report/229-feasibility.md#group-decisions) narrow America to a methods audit, Europe to source reconstruction and positive leads, and Asia to provenance qualification.

| Evidence available | Recommendation |
| --- | --- |
| Distinct animals and suitable data, with a credible control set | Propose the limited source-only pilot. Reserve new animals for a later independent test. |
| An intact copy could be detected but a deletion could not be resolved | Limit the test to searching for a counterexample. A failed search stays inconclusive. |
| Only reused material, uncertain identity or insufficient controls | Restrict the proposal to reconstruction or a methods audit. Identify the exact missing data. |
| The question has already been resolved with adequate evidence | Report the overlap and close or narrow the question before spending resources. |

## Beyond this plan

The [full study design](../../history/claude-conjectures-2026-12-19/brca1-study.md) is conditional. A later decision would cover the pilot, reproduction, qualification of controls, a frozen protocol and a blinded independent test. Only supported losses justify studying their timing and possible changes in other repair genes. Sequence comparisons alone cannot demonstrate how the animals compensate for loss.

No bulk downloads, biological runs, service setup, paid resources, remote jobs, Liatir or CellGemma changes, external contact or publication are part of this plan. Preserve contrary and inconclusive findings alongside positive results.
