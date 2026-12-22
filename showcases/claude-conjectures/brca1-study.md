# Do spadefoots and mustache toads retain BRCA1?

**Study plan for review · 19 December 2026 · [Claude Conjectures #229](https://conjectures.claude.com/genome-gazing/229)**

The first scientific question is whether the gene is intact in each animal. A blank spot in a genome database may reflect a gap in the sequence, an unrecognized gene or a real loss. We will try to find an intact copy before arguing for loss. The second question is when any confirmed losses happened. Only then would we explore whether other repair genes changed alongside them.

The [preliminary decision record](../../.context/history/claude-229-preliminary-review.md) supersedes the inventory assumptions below. Read the [reconciled register](datasets/229/README.md) and [pilot limits](report/229-feasibility.md) first. No frog sequence has been analyzed here. The [primary protocol](protocol.md#frogs) and [common safeguards](protocol.md#common-design) supply proposed thresholds. Freeze one consistent version before opening independent observations. Await explicit authorization before any pilot.

## 1. Find prior investigations and define the claim

Use **Life Sciences Literature** when connected to search PubMed, open full texts and preprints. Check the original articles, corrections, supplements and the papers citing them. Save date, source, full query, identifiers, eligibility reasons and the specific observation each paper supports. Search before data selection and again before submission.

- Combine BRCA1, BRCAI, BARD1 and their full names with Anura, Pelobatoidea, spadefoot, mustache or moustache toad, and each genus in the [source dossier](https://conjectures.claude.com/data/c/229/v2/page.json). Check historical species names. Independently search genome papers by species without a gene filter, then look in supplements and gene annotations.
- Search for reported retention, gene loss, missing annotation, divergent sequence and assembly errors. Search for direct replies to #229 and reuse of the same accessions. Distinguish newly collected specimens from new analyses of published files.
- Start with [developmental evidence on frog BRCA1 and BARD1](https://pmc.ncbi.nlm.nih.gov/articles/PMC59770/), [Spea](https://doi.org/10.1534/g3.119.400705), [Pelobates](https://doi.org/10.1093/dnares/dsac013) and [Leptobrachium](https://www.nature.com/articles/s41467-019-13531-5). An assembly paper alone does not adjudicate BRCA1 loss.

**Output** — an evidence table with author, sample, method, positive and negative observations, independence and remaining gap. If a credible paper has already settled a group, narrow the contribution to unresolved specimens, boundaries or disagreement.

## 2. Establish whose data are whose

Use **Life Sciences Databases** when connected, alongside [NCBI Datasets](https://www.ncbi.nlm.nih.gov/datasets/), the [Sequence Read Archive](https://www.ncbi.nlm.nih.gov/sra) and the [European Nucleotide Archive](https://www.ebi.ac.uk/ena/browser/home). Confirm coverage of each archive before relying on a connector. Start from the [input register](datasets/brca1-inputs.csv) and [metadata notes](datasets/manifest.md#frogs).

| Group | Reproduction example | Candidate outside the listed source | Immediate limitation |
| --- | --- | --- | --- |
| American spadefoots | *Spea bombifrons*, GCF_027358695.1 | *S. multiplicata*, SRR36744732 and SRR36744733 | One animal. Compare read identifiers, earlier draft material and file fingerprints. |
| European spadefoots | *Pelobates fuscus*, GCF_036172605.1 and *P. cultripes*, GCA_933207985.1 | Search for newly sequenced individuals and additional species. | Two alternate assemblies of the same *P. fuscus* animal do not add a specimen. |
| Mustache toads and relatives | *Leptobrachium ailaonicum*, GCA_032062155.1 | *L. liui*, SRR13345317 | Short DNA fragments could support a retained gene. They cannot alone establish a resolved deletion. |
| Relatives with the gene | *Pelodytes ibericus*, GCA_036172795.1 | Assemble a separate positive-control panel. | Keep control animals used to tune searches apart from the final sensitivity test. |

For every record resolve project, study, species, specimen, collection, laboratory, library, tissue, sequencing technology, genome version, accession aliases, file size, checksum and reuse terms. Map runs to specimens and specimens to evolutionary branches. Check SRR6265740 and SRR8991300 for duplicate deposition. A missing accession in the article does not establish independence.

**First review point** — deliver a dated inventory of eligible animals per group, overlaps, available raw DNA, missing evidence and a download budget. Lock the closing date before sampling. Retain all eligible records within an approved cap, with a predeclared selection order if oversubscribed. If no independent individual qualifies, limit the study to reconstruction and a methods audit. Do not describe a single new animal as confirmation across three groups.

## 3. Prove the method works and reconstruct the original observations

After approval, use a small desktop workspace containing only published controls and source examples. **Life Sciences NGS Analysis**, when connected, can help review sequencing formats, quality checks and workflow choices. Inspect its actual capabilities first. Record every command and dependency used outside Liatir. Start with one known positive genome and one source target. Measure time, disk and memory before expanding.

Reproduce each part of [Anthropic's evidence](https://conjectures.claude.com/genome-gazing/229) independently of the new-sample test.

| Part | Published comparison to recover | Check for a misleading result |
| --- | --- | --- |
| RNA, the messages made from genes | Separate the original 48 and 36 runs. Overall 0/84 versus 9/9 comparisons. Retain the source rule of detecting at least two of PALB2, TOPBP1 and BRCA2. | Recover the original query list and split if available. Recheck with the same species exclusions for target and control queries, then collapse duplicates. Tissue and low expression can hide genes. |
| Genomes and predicted proteins | Recheck the reported DNA searches, comparison genes, parsley frog hit and background scores. | Compare against unannotated sequence, unplaced pieces, alternate chromosome copies and raw DNA. Identify any missing source parameters. |
| BARD1, a partner protein | Recheck both ends of the gene in the two European species, including the reported 7 changes versus 31 expected. | Compare both published neutral reference choices and separate the less certain binding-region result. An intact region does not establish a new partner. |

Preserve exact source counts and corrected counts side by side. If code, query sequences or splits are missing, label the result partial. Keep failures even when a later method succeeds. Validate the independent search on 20 held-out retaining amphibian genomes, including divergent relatives, and blinded examples containing artificial gaps. Apply [the control thresholds](protocol.md#frogs) before examining new specimens. Stop and document failures if these controls fail.

## 4. Test for overlooked copies and physical loss

Freeze references, thresholds, missing-data policy, test cohorts, code, software versions and resource ceilings. Keep a second reader blind to the source verdict while reviewing ambiguous regions. An independent record cannot be used for tuning.

1. Search for the intact gene using full proteins and conserved regions separately. Check family identity against similar proteins, including BARD1. Examine candidate copies across the entire genome, including locations far from the expected one.
2. Locate the neighboring genes in retaining relatives. For each target, determine whether both sides occur in the expected order, the intervening DNA is actually sequenced and independent original molecules support any join. Record sequence depth, possible contamination, alternative explanations and conflicting copies.
3. Assign one of four outcomes per specimen using the [frozen criteria](protocol.md#frogs). An intact native copy challenges universal absence in that group. A resolved deletion supports physical loss. A disrupted copy is a distinct outcome. A failed search or ambiguous boundary remains unresolved. A functional claim about the protein requires separate evidence.
4. Aggregate only after checking discordant individuals. Require evidence in two distinct species with a retaining relative before proposing a lineage loss. If one intact animal is found, check its identity and sequence with another method before revising the conclusion. Preserve mixed outcomes within a group.

**Output** — a per-animal evidence table, neighborhood diagrams, coordinates, supporting molecule identifiers and a discrepancy log. Report recovery rates and uncertainty. Do not treat files, genes or molecules as statistically independent animals.

## 5. Reconstruct the history and look for alternatives

Map the supported states onto a published amphibian family tree built independently of BRCA1. Compare a shared ancestral loss with separate losses using both the tree and deletion boundaries. Count the same inherited change once. Repeat with plausible alternative branching orders, unresolved species left unknown and doubtful assemblies removed. Bound dates using neighboring dated branches only when the tree supports it.

Only if loss is supported, compare BARD1 and a small, literature-defined set of repair genes across affected branches and the closest retaining relatives. Freeze that set before comparisons. Account for shared ancestry, genome completeness and differences in tissues. Separate changes that predate the proposed loss from later changes. Use matched unrelated genes and correct for testing several genes. With one ancestral event, describe candidate differences without claiming repeated adaptation. Report alternative explanations, including a retained ancestral role for BARD1.

The catalog already discusses PALB2 and a negative result for a proposed DNA repair signature. A new interpretation must show what is genuinely additional. Sequence comparisons or AI predictions cannot demonstrate that a pathway compensates for BRCA1. No clinical extrapolation is planned.

## 6. Reproduce independently and prepare publication

Use separate Liatir workspaces for calibration, reconstruction and independent tests. Track input hashes, commands, pipeline versions, Jobs, Results, exclusions, failed attempts, costs and outputs per animal. Recompute the main calls from the underlying evidence with a second implementation. A clean replay on another host checks reproducibility. Only separate biological observations support independent validation.

Prepare the manuscript around the strongest defensible outcome, whether a confirmed loss boundary, overlooked copy, mixed result or documented detection limit. Show the sampling diagram, genomic neighborhoods, evolutionary tree and unresolved calls. Preserve small tables and evidence with the Showcase. Prepare a rights-reviewed external archive for large files and a visual reproduction guide. Registration, external contact, public deposit and submission remain future decisions.

## Execution and cost limits

- **First proposed work** — public literature and record reconciliation only, locally, with no paid compute or large data downloads. Review the cohort before selecting a pilot.
- **Calibration pilot** — after approval, stage one comparison at a time. Estimate total bytes from actual archive records before download. Use Liatir for file checks and review, with explicitly recorded specialist tools for protein searches and long-read mapping. The default Minimap2 pipeline preset is unsuitable for this long-read check.
- **Larger runs** — follow the [execution audit](report/execution.md). Use a compatible Linux server over SSH for portable pipelines or the Linux command line for a repeatable replay. Desktop Scripts cannot be sent directly to the server. Justify a study-specific .lia Plugin only if portability requires it. No core change or CellGemma work. An optional model search must show added sensitivity on controls without inflating false matches.
- **Budget** — the earlier USD 9.16–36.64 Runpod scenario covered four genomes and targeted checks only. It excludes the 20-genome control panel, complete RNA reconstruction, independent replay and any broader study. No full-study price can be defended before the inventory and pilot. Re-estimate by stage from measured throughput, storage expansion and a fresh price read. No rental or graphics processor is required for planning.
