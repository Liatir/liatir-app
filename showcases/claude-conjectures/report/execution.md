# Proposed execution and budget

**Use the desktop first.** For [#229](../brca1-study.md), the [preliminary inventory](../datasets/229/README.md) is complete. The [limited pilot](229-feasibility.md#bounded-pilot-for-a-later-decision) awaits explicit authorization. The worked example below concerns the original feasibility leader. For #266, the first useful output is a count of eligible unrelated pairs by group, prepared without examining the length pattern. It can cost USD 0 in cloud fees. No hardware was allocated or benchmarked. These are engineering estimates for review.

## What was verified

Read the public [Showcase](https://liatir.com/showcases/overview), [Scripts](https://liatir.com/pipeline/scripts), [server](https://liatir.com/pipeline/servers), [terminal](https://liatir.com/command-line/overview) and [command reference](https://liatir.com/command-line/commands) alongside source at `e8cb1d0268d9b9fbe6b42618fca93c2e833f4907`. The current Markdown editions of the latter three were accessible directly. Some indexed HTML is older. The [repository status](../../../.context/state/current.md) records successful server tests on three desktop operating systems (GitHub run 48216017792) and release 1.2.0. This review checked code and recorded evidence. It did not run a desktop session, terminal command against Liatir, server test or study.

| Surface | Available now | Boundary that affects this work |
| --- | --- | --- |
| Desktop | Workspaces, Data, Tools, visual pipelines, workspace Python Scripts with declared packages, Jobs and Results. [Registry](../../../frontend/src/lib/tools/pipeline-registry.ts) and [pipeline engine](../../../frontend/src/lib/stores/pipeline.svelte.ts). | The [single-cell study](../../single-cell-foundation-benchmark/README.md) is a specific comparison. Its resume and validation machinery is not a generic study runner. Verify Windows native-tool availability through the Linux environment on Windows before a pilot. |
| Server from desktop | [Graph and prerequisites](../../../frontend/src/lib/remote/graph.ts), [SSH client](../../../src-tauri/src/bridge/remote.rs), [server](../../../src-tauri/src/helpers/remote_server.rs), [Jobs and reconnect](../../../frontend/src/lib/remote/runs.svelte.ts), [returned paths](../../../frontend/src/lib/remote/report.ts). SSH is the secure connection to a Linux computer. | Pipelines only. API Connector requests, Scripts and External Workflows are refused, including nested steps. Declared file inputs move, paths embedded in a text table do not. Local and server copies need matching Plugin name/version and any required AI Models. Verify their hashes separately. |
| Linux command line | [Command definitions](../../../src-tauri/src/bridge/headless.rs), [runner](../../../frontend/src/lib/headless/runner.ts), [queue](../../../frontend/src/lib/headless/queue.ts), [display](../../../src-tauri/src/helpers/xvfb.rs). The `liatir` executable runs the app with its window hidden. | Linux only. Still needs a real display or Xvfb, a virtual display. Close the interactive app for that user. The separate `lia` developer utility is for Plugin authors. No command to import a stand-alone workspace Script is declared. |

**Tool boundaries.** The [seqkit step](../../../frontend/src/lib/tools/qc/seqkit.ts) computes sequence statistics. Samtools steps provide indexing and alignment counts. BWA-MEM maps short DNA reads, including paired reads, and writes SAM, a text alignment file. Its index and the Samtools sequence index are written beside the input. Stage writable, isolated copies or prebuild verified indexes. Avoid concurrent index writes. The [Minimap2 step](../../../frontend/src/lib/tools/alignment/minimap2.ts) exposes reference, reads and threads. The runner defaults to `sr` (short reads) and the schema lacks a preset input. Never assume a correct long-read alignment from this step. BCFtools filtering and summaries do not call mutations. The registry does not expose a general protein homology search, evolutionary tree builder, bulk RNA splice aligner, ribosome footprint analysis, regression or resampling engine.

The supplied [limma Plugin](../../../examples/plugins/r-limma/.lia-manifest.json) compares two groups of logged expression measurements. It cannot implement these primary tests. No existing study-specific Plugin was identified. Check the installed inventory before development. A file-summary example offers no scientific shortcut.

## Proposed sequence after approval for the original #266 example

1. **Local feasibility only.** Create an isolated #266 reconstruction workspace. Save dated public metadata and the exclusion ledger. Compare paired accessions, projects and species before reading outcomes. Use a small calibration-only panel to estimate counts, disk and elapsed time. Start with 4 processor threads, 8–16 GB working memory and 5 GB free scratch for at most 20 old pairs. Stop at that limit. Keep the independent panel closed.
2. **Desktop analysis design.** Import annotation tables and, when needed, sequence files through Data. Run seqkit on compatible sequence files. Use a study-local Python Script for coordinate parsing, checks and statistics on precomputed comparison tables. It needs a small, auditable set of packages such as NumPy, pandas and statsmodels. The orientation-specific comparison and grouped uncertainty estimates are the concrete reasons to author study code later. Do not feed tables into a sequence step. Inspect failed Jobs, verify the Result and export the run evidence. Keep raw input and final estimates separate.
3. **Portability only when justified.** If the certified panel outgrows the desktop, package the exact reviewed statistical code as a versioned Python .lia Plugin with typed file inputs and outputs. A self-contained data bundle or individual declared files must include everything the remote step needs. Freeze a dependency inventory, verify offline use after preparation and compare a golden fixture on each host. For specialist binaries use an explicitly versioned study preprocessing environment or a supported Native Plugin after review. Label computations performed outside Liatir. No core feature, new shared type or CellGemma change is justified.
4. **Linux replay.** Use a fixed workspace, import the reviewed Plugin with `liatir plugins import` and the exported pipeline with `liatir pipelines import`. Confirm available names with `liatir list` and the actual input keys with `liatir help`. A named Script already in the Linux workspace may run locally there. Importing an exported pipeline does not establish that its local workspace resources were transferred. Use the same version on both hosts. Check the installed command's help for `--json` because older versions lack it. Save standard output, errors, exit code and Result ID. Status 0 indicates command success, 1 execution failure, 2 usage error, 3 environment unavailable. Validate output content independently.
5. **Optional server from the desktop.** Prepare a Linux account with Liatir on the noninteractive command path, a compatible protocol, a working display, full SSH command and byte-stream support, adequate free space and the identical Plugin already installed. In the pipeline editor select that server. The app checks prerequisites, deduplicates inputs by file fingerprint and starts a detached run. Once started it survives desktop closure. Reopen, inspect Jobs and fetch the Result. A failed connection during cancellation can leave computation running. Confirm server completion separately. Files persist there. Keep per-run output locations unique and verify the fetched hashes before approved cleanup.
6. **Choose one submission path per run.** The desktop server path and a Linux terminal session both use the same execution engine. Repeating a calculation through both tests portability only. The terminal queue defaults to one active run and waits across workspaces. AI Model work is serialized. Do not assume a detached terminal session merely by invoking a command. Keep default concurrency until measured. Prefer an existing compatible server. [Runpod distinguishes proxy access from full SSH](https://docs.runpod.io/pods/configuration/use-ssh). Do not assume a priced CPU instance provides remote command transport, a suitable Linux desktop stack or persistent storage. Verify compatibility before any future spend.

Illustrative Linux syntax for a known native step on a future calibration file, never executed here. The file is a placeholder. No candidate pipeline or Plugin currently ships.

```sh
liatir list --workspace "Conjecture 266 calibration" --json
liatir help seqkit-stats --workspace "Conjecture 266 calibration" --json
liatir run seqkit-stats --workspace "Conjecture 266 calibration" --input inputFile=calibration.fa --input threads=4 --json
```

## Scientific fit

| Candidates | Existing steps worth using | Required study work outside those steps |
| --- | --- | --- |
| #266 | Data, optional seqkit, Python Scripts | Fixed annotation reader, independent relatedness table, reciprocal protein matching, weighted logistic regression and genus bootstrap. Use published pair assignments only for reproduction. |
| #229, #235, #289 | seqkit, Samtools index, BWA-MEM on short DNA and genome viewer | Translated searches, conserved-neighbor analysis, protein trees and properly configured long-read mapping, with read-level confirmation. |
| #49 | seqkit, index and visual review | Repeat-aware self-comparison, junction counting, explicitly configured high-accuracy long-read mapping and null simulation. |
| #273, #296 | Data, sequence quality, visual inspection | Existing comparative alignments and gene projections, independent locus calls, ancestral reconstruction and simulated selection. Use processed expression tables only for secondary checks. |
| #290 | FastQC, BWA-MEM on DNA, Samtools counts and BCFtools summaries | Joint callable-site genotyping, contamination and copy-number controls, splice-aware RNA mapping, source-level clustering. Stage by specimen to bound alignment storage. |
| #152, #177 | Data, optional variant summaries or sequence statistics | Opportunity-adjusted family comparisons or matched compositional break analysis using Python or R. |
| #63, #155, #161 | Data and sequence statistics | Matched comparisons of existing annotations or specialist alignments and tree robustness tests. |
| #25 | FastQC, Data and Results | Ribosome-specific mapping, frame offsets, isoform competition and targeted review of existing spectra. |

**AI Models and AI Tools.** None is required for any ranked primary test. [CellGemma E4B](../../../.context/state/roadmap/cellgemma/RELEASE_CHECKLIST.md) is a candidate for predicting gene activity after perturbations in specific human A549 and K562 contexts. It has no qualified role in bacterial spacing, frog genomes, moth chromosomes, mammalian evolutionary losses or mouse MC38 lineage identity. Even for #25 or #152, predicted expression cannot identify translation or the parent of a mutation. Reference agreement does not demonstrate biological accuracy. No changes or runs.

Geneformer and scGPT are optional exploratory representations for compatible human cell expression, with no role in identifying DNA joins, ancestry or gene loss. Mouse inner-ear observations for #273 should first be aggregated by animal. Boltz-2 or Protenix might visualize a proposed structure in a later study. An external protein language model might flag divergent homologs for #229, #155, #235 or #289 only after comparison with conventional searches on known positives. Training overlap, model version and matching false-positive rates would have to be reported. Neither structural plausibility nor a model's failure to find a match establishes function or absence. Exclude these optional analyses from this budget.

## Resources

The following are **planning scenarios**, not measured runtimes, quotes for a completed discovery or spending authorization. The processor (CPU) runs the analysis. RAM is working memory. Every row requires **zero graphics processors (GPU) and 0 GB graphics memory (VRAM)**. Use streaming, staged inputs and existing alignments. The disk column includes temporary work space. A study requiring whole database regeneration, a full mammalian realignment, all source reads, a second replay or additional retention needs a fresh estimate.

Runpod **list-cpu-types** read, 19 December 2026, product POD with availability requested at 8 and 16 virtual CPU threads. The three selected Secure Cloud configurations returned HIGH availability for the indicated counts. Derived hourly compute prices are exact products of the returned unit prices. Capacity is a snapshot, not a reservation.

| Profile | Runpod ID | Virtual CPU threads | RAM GB | Maximum container disk GB | USD per thread-hour | USD per hour |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | cpu3g | 8 | 32 | 80 | 0.04 | 0.32 |
| B | cpu5g | 16 | 64 | 240 | 0.046 | 0.736 |
| C | cpu5m | 16 | 128 | 240 | 0.065 | 1.04 |

Estimate = elapsed hours × (compute per hour + disk GB × 0.10 / 730). The disk allowance uses [published Pod pricing](https://docs.runpod.io/pods/pricing) for temporary container disk and an assumed 730-hour month. Estimates assume one machine, staged data, a single pass and no persistent volume or paid idle time after export. They exclude labor, tax, reprocessing, external archive costs and any required additional capacity. Include installation and transfer in actual billed wall time. A stopped container loses its temporary disk. Export and verify evidence before shutdown. Recheck live price, capacity and permissions for any future proposal.

| Study | Profile | Disk GB | Hours | Runpod USD | Scope assumption |
| --- | --- | ---: | ---: | ---: | --- |
| #266 | A | 40 | 3–12 | 0.98–3.91 | ≤1,000 pairs, annotation tables |
| #229 | B | 200 | 12–48 | 9.16–36.64 | four large genomes plus targeted read checks |
| #49 | B | 200 | 10–40 | 7.63–30.54 | two assemblies and one independent long-read set |
| #273 | C | 230 | 36–144 | 38.57–154.30 | precomputed alignments and staged locus subsets |
| #290 | B | 230 | 24–96 | 18.42–73.68 | 8–12 exomes, one library staged at a time |
| #152 | A | 75 | 4–20 | 1.32–6.61 | public autosomal tables in partitions |
| #63 | B | 180 | 20–80 | 15.21–60.85 | existing calls and matched neighborhood tables |
| #25 | B | 180 | 20–90 | 15.21–68.46 | one footprint study at a time |
| #177 | A | 60 | 4–16 | 1.31–5.25 | four assemblies plus subset checks |
| #155 | B | 150 | 12–72 | 9.08–54.47 | curated protein set and tree comparisons |
| #296 | C | 230 | 48–192 | 51.43–205.73 | 20 assembled genomes, staged annotations |
| #235 | B | 200 | 24–96 | 18.32–73.29 | ten genomes and selected reads |
| #161 | C | 200 | 48–240 | 51.24–256.18 | published marker panels and simulations |
| #289 | B | 220 | 24–120 | 18.39–91.94 | ten genomes plus targeted checks |

The #266 range assumes roughly one hour for preparation plus 2–11 hours for checking pair tables, model fits, resampling and export. It excludes generating genome databases. Other ranges are coarse scenarios by workload, especially for #273 where full input retrieval could dominate. Refit estimates from a bounded reference sample and one timed block of resampling, using observed peak memory, temporary file expansion and transfer throughput. Stop on a breached cap, retain partial evidence and revise the estimate before repeating.

## Publication record

Keep a separate workspace and parent run for each candidate, partition, host and attempt. Save the frozen protocol hash, input and exclusion manifests, biological unit map, accession versions, archive checksums, licenses, command and pipeline export, Plugin hash, package locks, reference and model versions if any, seeds, numeric settings, machine, elapsed time, memory, disk, cost, Job IDs, Result IDs, logs and output fingerprints. A Result alone does not capture every scientific assumption. Preserve failures and incomplete attempts with missing values and reasons. Require exact agreement on row membership and integer counts, and a prespecified absolute tolerance of 10⁻⁶ for primary statistics on identical resamples. Investigate larger differences before interpretation.

Follow the existing Showcase package structure for source, datasets, runs, small result tables, figures, report and validation. A second analyst should regenerate the main tables and audit borderline exclusions. Archive redistributable large files separately with a persistent citation and integrity checks after approval. Keep the public presentation gated on measured outcomes, limitations, independent checks and owner review, regardless of direction.
