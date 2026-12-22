# Which moth chromosome joins are real?

**Decision, 20 December 2026 · Narrow #49.** The most promising paper would measure how often apparent joins between distant DNA fragments survive a change of measurement, then test whether the same ordered joins occur on individual molecules in a separately collected animal. The present material supports a methods feasibility study. Independent confirmation and a broad evolutionary paper remain out of reach. No pilot has run.

[Evidence register](../datasets/49/README.md) · [Search and validation record](../validation/49/README.md) · [Draft statistical protocol](../protocol.md#moths) · [Software audit](execution.md#scientific-fit)

## What is already public

[Anthropic v3](https://conjectures.claude.com/genome-gazing/49) reports approximately 54,000 fragments on an extra chromosome of the dingy footman. The [genome note](https://doi.org/10.12688/wellcomeopenres.23966.1) and the [NCBI chromosome record](https://www.ncbi.nlm.nih.gov/nuccore/OY759251.1) precede the conjecture. The proposed pattern and second-animal observation are already public. The following numbers are source claims. None has been reproduced here.

| Claim | What it could show | What prevents a stronger conclusion |
| --- | --- | --- |
| 42 of 47 selected species had apparent joins. Fragment lengths showed repeated peaks in 27 of 42. A blind screen found 22 of 1,208 species, 13 strongly. | An unusual length distribution. | All 22 enter the 47. The samples overlap. The strong contrast with zero of 1,504 other insects lost significance in comparable assemblies. Test quality, repeat composition, fragment-detection thresholds and the full period search. |
| Long molecules crossed several consecutive joins in the original order. | Physical adjacency in the sequenced material. | Most molecules contributed to assembly. Of the 169 highlighted reads, 52 came from a seahorse. Reads cannot stand in for independent animals. |
| The second footman contained 10,146 of 10,548 short junction signatures versus one of 9,846 artificial signatures. *Erebia albergana* had 454 of 519. | Strong evidence worth challenging. The footman comparison used two read pairs and sequences 32 bases long. | A short exact match can occur at another copy. It need not span the larger series at the reported location. The wider footman set of 22,590 of 23,420 overlaps the first. |
| Eight of 16 species showed sharing, three partial sharing, two none and three indeterminate. | Repeated observation in a second animal is consistent with inheritance. | Two contamination filters were relaxed without naming affected species. No pedigrees. Repair, repeated insertion, mobile elements, collapsed repeats or library artifacts remain possible. Fragment spacing cannot identify the cell of origin. |

The [machine-readable source](https://conjectures.claude.com/data/c/49/v3/page.json) describes custom programs, thresholds and figures. The listed files lack complete coordinates, code, parameter choices, run outcomes and a case-by-case key. Reimplementation could yield a partial reconstruction. Source discovery uses **at least four junctions** in 20,000 bases, with neighboring sources over 20,000 bases apart. Four fragments alone are insufficient.

## A testable weakness

The 15 accessions listed in dat4, separate from the footman, fall into three equal groups in both [NCBI experiment metadata](../datasets/49/second-animal.csv) and [ENA preparations](../datasets/49/preparations.csv).

| Count | Measurement | Consequence |
| --- | --- | --- |
| 5 | Whole-genome short reads | Best starting point for local recurrence. Account for amplification, duplicates and repeat copies. |
| 5 | Targeted capture, which enriches selected regions | The listed four examples omit a fifth, [SRR27778001](https://www.ncbi.nlm.nih.gov/sra/?term=SRR27778001). Estimate sensitivity in equally capturable regions. A missing off-target match can be uninformative. |
| 5 | Hi-C, which joins DNA pieces that were physically close | Distinguish native continuity inside a read from [laboratory ligation](https://pmc.ncbi.nlm.nih.gov/articles/PMC4706059/). A pair connecting distant regions does not demonstrate consecutive sequence in the chromosome. |

A precise preselected sequence recurring inside multiple reads is harder to explain by random ligation than a contact between their two ends. The source also used simulated and ordinary controls. **These metadata give no corrected fraction and do not establish an error in the reported eight.** Additional runs were searched and assignment of outcomes to libraries is missing.

## Where a paper could contribute

[Inspector](https://doi.org/10.1186/s13059-021-02527-4) and [CRAQ](https://pubmed.ncbi.nlm.nih.gov/37848433/) already use reads to diagnose assembly errors. A [silkworm preprint](https://doi.org/10.64898/2026.07.21.739781) questions the accuracy of repetitive W chromosomes. [Previous work on extra chromosomes](https://doi.org/10.1038/s41437-025-00758-w) supplies biological alternatives. General assembly checking, a new interface and redrawing the original figure provide little scientific novelty.

The proposed contribution is a blinded comparison of short signatures, contact libraries and direct molecule support for the **same candidate joins**, measuring false support, missed joins and unmeasurable cases. A systematic, independently demonstrable error could support a methods paper even if few joins survive. A recurrent series of rare, ordered joins with different neighboring genetic variants in independent collections would strengthen the biological paper. A single additional short match has low editorial value.

The [20 December search](../validation/49/README.md) found no public project explicitly retesting #49. The search interval since release is short. The new [study of #235](https://doi.org/10.5281/zenodo.25456450) disqualifies the former reserve under the agreed competition rule. A priority claim or journal acceptance cannot be guaranteed.

## Available evidence

- **Calibration.** Of 29 contact runs across the named species, 21 match a specimen with long whole-genome reads. They represent 19 specimen identifiers. Set the Italian animal aside entirely. The remaining 18 are source-assembly donors. None is one of the five dat4 contact specimens. These comparisons cannot reclassify the source's five animals by proxy.
- **Most informative technical control.** The [Cosmia study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10517310/) confirms the same animal provided long reads, Chromium linked short reads and Hi-C. It is the only triple match in the screened set. The second footman has contact and linked short reads but lacks an independent long-read set. Comparing protocols also changes length, depth, chemistry and preparation. A discrepancy alone cannot identify its cause.
- **Biological challenge.** Of 37 long-read runs from 27 named species, only [ERR18253411](https://www.ebi.ac.uk/ena/browser/view/ERR18253411) survives direct specimen exclusions. The [2021 genome paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC8364986/) and [sample label](https://www.ncbi.nlm.nih.gov/biosample/SAMN17108528) disagree on donor provenance. Italian sex is unknown and [selection metadata](https://www.ebi.ac.uk/ena/browser/view/ERX17644847) indicate possible amplification. Availability before the conjecture leaves exposure unresolved. A clean positive could support physical recurrence between collections. Absence could reflect chromosome or population differences. **Zero specimens currently clear every independence check.**
- **Further discovery.** The 59 later ENA runs represent 52 other species. [Lopinga and Hedya](../datasets/49/README.md#further-collections) offer ways to test generalization if an eligible locus is found. Neither is a registered replacement for a failed primary case. No panel supports a prevalence estimate.

## Proposed experiment and stopping rules

1. **Start with old assemblies.** Recheck competition, project terms and file identities. Freeze all choices before new reads. Reconstruct the reported definition separately from any stricter definition. Search both strands, include alternate placements, repeats and unplaced scaffolds. Track every excluded window. Require unique origin evidence for each fragment separately from uniqueness of the joined context. Keep an ambiguous category. Compare the extra footman chromosome to ordinary chromosomes, sequence gaps and difficult repeat-matched regions.
2. **Check eligibility without looking at the Italian data.** Retain the draft floor of 20 eligible joins across at least three neighborhoods separated by 100 kb. Overlapping windows, duplicated families and linked chromosome blocks may still be one event. Require the common power check before formal inference. Three blocks alone are insufficient for a useful two-sided paired sign randomization. If the floor fails, stop the recurrence arm. A positive control failure stops both arms.
3. **Calibrate on old material.** Reconstruct the footman signature counts separately from the reported 23-base search. Recover source rules for full sharing, at least five joins, at least 0.15 times ordinary recovery and at least five times simulated recovery. Repeat with strict contamination filtering throughout and separate whole-genome, capture and contact results. Never convert absent records or poor coverage to zero. Test sensitivity to barcodes, ligation sites, repetitive copies and read depth.
4. **Test the method.** Use *Cosmia* for development. Freeze disjoint species for evaluation before inspecting candidate outcomes. Withhold entire related groups when possible. Compare matched callable regions at matched depth and effective length. Include planted true and false joins in realistic repetitive backgrounds, ordinary adjacency, alternative haplotypes, displaced copies and swapped distant partners. Keep naturally ambiguous regions separate from known synthetic truth. Benchmark against a simple word search and at least one established assembly evaluator inside Liatir. Quantify false positives, sensitivity and abstention per species with uncertainty. If gains vanish on held-out species, drop the method claim.
5. **Only after clearing independence**, lock the [primary recurrence test](../protocol.md#moths). Require at least three distinct template families with different ends and reliable anchors on both sides. Require consistent order across consecutive joins for a tract claim and an independent mapping check. Match ordinary and artificial joins by local coverage, repeat class, distance, copy number and anchor quality. Confirm at least 80% ordinary recovery. Seek direct evidence of the competing unjoined structure. Use blocks for uncertainty and state when there are too few. A negative is interpretable only in present, measurable chromosome regions. Replication across collections does not demonstrate transmission from parent to offspring.

The recurrence study and methods benchmark have different endpoints. Freeze their hypotheses, evaluation partitions, error controls and sample sizes separately. Do not select the better-looking result after inspection. If comparable new evidence cannot clear the independence and calibration gates, close the broad biological claim.

## Can everything run in Liatir?

**Feasible in principle with development, unproved today.** The [Data page](../../../docs/data/overview.md) registers files by path and accepts compressed input. The [Native Plugin interface](../../../docs/plugins/plugin-context.md) can access those paths. The [runtime](../../../src-tauri/src/bridge/plugin_subprocess.rs) checks platform and bundle trust and creates a per-run directory. The [example](../../../examples/plugins/native-file-summary/src/main.rs) reads an entire text file. Its memory behavior is unsuitable here.

The [alignment step](../../../frontend/src/lib/tools/alignment/minimap2.ts) lacks the preset field. The [runner](../../../frontend/src/lib/tools/pipeline-registry.ts) defaults to short reads. No existing end-to-end path was found for repeat-aware discovery, library-specific controls, template deduplication and blinded statistics. If the constraint permits only current built-ins, stop here.

A proposed Native .lia Plugin would need to meet the following conditions inside Liatir.

- Bind archive identifiers, published checksums, raw input paths, software versions and split assignments to the job. Provide an in-app retrieval and verification step for strict accession-to-report replay, plus offline replay from unchanged local files. Test large-file handling, cancellation, resumption and digest checks first. No external conversion, terminal analysis or manual filtering.
- Stream compressed inputs with bounded memory. Run source discovery, length-appropriate mapping, repeat checks, controls, comparisons, figures and export as declared steps. Keep indexes and scratch space separate by run. Save compact tables, settings, excluded cases, warnings, software identities and figures to Results before cleanup. Reconcile all counts in a clean local replay. Verify redistribution rights and platform support for each embedded dependency.
- Demonstrate a known-answer test and a second implementation for decisive statistics. Fail visibly on missing modes, incomplete files or unsupported archives. An outside analysis imported for display would fail the owner's requirement. No Plugin has been built or installed. No core, CellGemma, external service or accelerator requirement has been established.

## Resource envelope for a later authorization

Decimal GB, archive sizes only. [File metadata](../datasets/49/references.csv) and [run manifest](../datasets/49/genomic.csv) supply byte counts. Count each run once and add all compressed parts. Values are preflight estimates with no measured throughput, memory use or running time.

| Separate decision | Compressed inputs | Proposed boundary |
| --- | ---: | --- |
| First, source-only eligibility | 253,633,648 + 180,512,034 bytes = 434,145,682 bytes | Footman and Chinese references only. Try four CPU threads, 16 GB working memory and 20 GB temporary space on an existing machine. Cap one working day. Stop on resource excess or missing positive control. |
| Later, footman partial reconstruction | 36.35 GB including primary reference, ERR11867197 and ERR11872546–49 | Excludes alternate assembly and extra source libraries. Allow 32 GB memory and 100 GB free storage as starting limits. Stream and measure before expanding. |
| Optional three-protocol benchmark | 111.16 GB including *Cosmia* reference and ten runs | Allow 200 GB free with streaming and compact output. Includes linked reads. The 18-specimen contact and long-read comparison alone totals 1,164,403,367,357 advertised bytes, before references or scratch space. It overlaps this row. |
| Separate sealed challenge | 13.70 GB for the Italian long reads | Excluded from pilot. Contact data are a different measurement from the same donor. |

Proposed external spending cap **€0** on existing hardware. No provisioning or automatic fallback. Electricity and development time are real costs. An illustrative 100 W average for eight hours at €0.30 per kWh would cost €0.24. Neither wattage nor tariff was measured. Budget engineering separately after a design review. No credible cloud estimate or manuscript success rate follows from these records.
