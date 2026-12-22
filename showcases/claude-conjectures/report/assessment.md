# Catalog audit and scientific priorities

**19 December 2026 · planning evidence only.** [The launch announcement](https://www.anthropic.com/conjectures) and [the research paper](https://assets.claude.com/2f8597c2309bb90e3d0ff585508583bc4a045f3b.pdf) describe a large exploratory search. Its selected examples have already passed many opportunities for a striking result to appear. New tests should use a different sampling frame and controls that also went through selection.

## Coverage and audit trail

The [public index](https://conjectures.claude.com/data/index.json) at revision `1797648045` contained one collection, [Genome Gazing](https://conjectures.claude.com/genome-gazing), published 17 December 2026. All 270 distinct identifiers agreed with the navigation links. All 270 current version documents were retrieved. Each matched its index ID, version, status and title. They contained 1,070 evidence blocks and 1,711 data blocks, including acknowledgments. Blocks are editorial units, never counts of independent datasets. The public catalog scope excludes unpublished candidates and old revisions.

- Index SHA-256 (a file fingerprint) was `952d0f9dc4597041a3d84dc652b9224efbea39c7d13380b4046c8255472dab94`. The catalog navigation HTML fingerprint was `5548c8c54f1f4845cd5cdd829ecb3ac1ca1907624745e19dfacf940ad674e219`.
- [The screening ledger](../datasets/catalog.csv) has one original short label, review tier, reason, section and scope per ID. The human page can change. The source column points to the exact version retrieved. To audit, select the index version whose number equals current_version, resolve its path under the site's data directory and hash the response bytes before decoding. Compare the page fingerprint, status and release time. Count body blocks labeled evidence and data. For distinct_accession_mentions count unique word-bounded matches to `(?:[SED]RR\d+|PRJ(?:NA|EB|DB)\d+|GC[FA]_\d+|GSE\d+)` across block Markdown. This intentionally misses many identifier systems, ranges and version suffixes. Fourteen pages had zero such matches. No score depends on that count. Preserve the old ledger when refreshing.
- First pass used all titles, catalog metadata, extracted evidence/data counts and a claim-level judgment. Read summaries, evidence, limitations and input descriptions selectively in the deeper pass. This was a single-reviewer screen. No implication of full text peer review of 270 dossiers, execution of author code, download of underlying datasets or exhaustive prior-art clearance. Before registration, a second reviewer should independently classify all direct candidates and a random 10% of other exclusions and document disagreements.

## What public computation can decide

**D** means the central sequence pattern, count or comparative placement admits a direct computational test in specified data. It does not imply enough independent data exist or that the mechanism can be identified. **P** means a meaningful component is measurable while the broader claim remains open. **M** means the decisive observation is missing, typically chemical identity, interaction, activity, causal attribution or a biological process. **F** retains the publisher's finding status. IDs 31–34 have preliminary laboratory evidence from Anthropic. They are outside the new-conjecture priority list.

| Section | D | P | M | F | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Genetic codes | 2 | 2 | 40 | 0 | 44 |
| Gene editors | 3 | 8 | 47 | 2 | 60 |
| Splicing | 0 | 22 | 21 | 0 | 43 |
| Central dogma | 0 | 1 | 2 | 0 | 3 |
| Genome rearrangement | 3 | 21 | 9 | 0 | 33 |
| Mobile DNA | 2 | 12 | 18 | 1 | 33 |
| Cellular complexity | 7 | 2 | 23 | 1 | 33 |
| Animals and humans | 3 | 14 | 4 | 0 | 21 |
| **Total** | **20** | **82** | **164** | **4** | **270** |

Twenty direct candidates are worth distinguishing from the much larger set of computationally interesting predictions. We prioritized questions with a concrete rival explanation, potential independent observations, a scientifically informative negative result and a manageable next test. Fourteen entered the scored comparison, including five partial questions with consequential measurable components. Other entries are deferred, not declared false.

Of the direct questions outside scoring, **#200, #120 and #242** need stronger lineage or library independence to separate ancestry, preparation and repeated assembly artifacts. **#283 and #318** have potentially verifiable domain arrangements but the interesting functional claims go well beyond gene architecture. **#112** needs stronger separation of host fragments and short matches. **#208, #217, #223, #279 and #315** are remote ancestry questions where similarity, convergence and direction of transfer are especially difficult to distinguish. Their individual reasons and versioned sources remain in the ledger. Among partial questions, apparent losses in #14, #38 and #252 would still leave the cell or pathway-level conclusions unresolved. #232 needs reciprocal crosses with reliable parent labels. #233 cannot isolate a direct magnetic effect from a single confounded cohort. #281 needs direct protein evidence.

## Ranking

A score measures the value of commissioning an investigation now. No score measures the probability that Anthropic is correct. The weights and marks are judgment calls made after reading the public evidence and before any new measurements. Minor differences are weak tie-breakers.

- **D · Decisiveness, 30%.** From 0 for prediction only to 4 for a directly observable primary claim in specified samples. A 3 leaves a material interpretation open, a 2 resolves a narrower surrogate and a 1 is indirect.
- **I · Independence, 25%.** 0 for no route, 1 for a likely underpowered or missing key stratum, 2 for plausible pools with uncertain overlap, 3 for a dated or physically distinct sample frame with residual checks, 4 for sufficient audited independent units. No candidate earned 4.
- **F · Falsifiability and controls, 20%.** 0 for no discriminator, 1 for severe confounding, 2 for incomplete negative controls, 3 for strong tests with residual bias, 4 for explicit competing explanations and sensitive positive and negative controls.
- **N · Added scientific value, 15%.** 0 for duplication, 1 for limited novelty, 2 for a narrow extension, 3 for a new comparative resource or serious robustness test, 4 for a consequential correction or counterexample. Both signs can earn 4.
- **L · Liatir fit and cost, 10%.** 0 unavailable, 1 large bespoke analysis, 2 specialist methods outside current steps, 3 substantial native reuse or table analysis, 4 bounded local computation with a small study-specific statistical step. Convenience cannot compensate for weak evidence.

Score = (30D + 25I + 20F + 15N + 10L) / 4. Here D and F are scoring dimensions, distinct from the ledger's scope codes.

| Rank | Candidate | D | I | F | N | L | Score |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | [266](https://conjectures.claude.com/genome-gazing/266) · Spacer length periodicity | 4 | 2 | 4 | 3 | 4 | **83.75** |
| 2 | [229](https://conjectures.claude.com/genome-gazing/229) · Frog BRCA1 loss | 4 | 2 | 4 | 4 | 2 | **82.5** |
| 3 | [49](https://conjectures.claude.com/genome-gazing/49) · Moth chromosome mosaics | 4 | 3 | 3 | 3 | 2 | **80** |
| 4 | [273](https://conjectures.claude.com/genome-gazing/273) · Joint mammalian gene losses | 4 | 2 | 3 | 4 | 2 | **77.5** |
| 5 | [290](https://conjectures.claude.com/genome-gazing/290) · MC38 sample identity | 3 | 2 | 3 | 4 | 3 | **72.5** |
| 6 | [152](https://conjectures.claude.com/genome-gazing/152) · Parental origin of duplications | 4 | 1 | 3 | 3 | 3 | **70** |
| 7 | [63](https://conjectures.claude.com/genome-gazing/63) · Giant RNA neighborhoods | 3 | 2 | 3 | 3 | 2 | **66.25** |
| 8 | [25](https://conjectures.claude.com/genome-gazing/25) · LINC03112 coding potential | 3 | 2 | 3 | 2 | 2 | **62.5** |
| 9 | [177](https://conjectures.claude.com/genome-gazing/177) · Bacterial composition changes | 4 | 1 | 2 | 2 | 3 | **61.25** |
| 9 | [155](https://conjectures.claude.com/genome-gazing/155) · Dinoflagellate gene family | 3 | 2 | 2 | 3 | 2 | **61.25** |
| 11 | [296](https://conjectures.claude.com/genome-gazing/296) · Invertebrate chromosome scrambling | 3 | 2 | 2 | 3 | 1 | **58.75** |
| 11 | [235](https://conjectures.claude.com/genome-gazing/235) · Mite polymerase loss | 2 | 2 | 3 | 3 | 2 | **58.75** |
| 13 | [161](https://conjectures.claude.com/genome-gazing/161) · Deep evolutionary placement | 3 | 1 | 1 | 4 | 1 | **51.25** |
| 14 | [289](https://conjectures.claude.com/genome-gazing/289) · Fish hormone loss | 2 | 1 | 2 | 3 | 2 | **47.5** |

**Sensitivity.** The initial #266 mark of 3 for independence fell to 2 after checking the [available species comparisons](../datasets/manifest.md#spacers). Equal weights keep #266 first (85) and preserve the top five. Giving independence 40% (25/40/15/15/5) favors #49 at 80, ahead of #229 at 77.5 and #266 at 76.25. Giving novelty 35% (25/20/15/35/5) puts #229 first (87.5), followed by #273 (83.75) and #266 (81.25). Lowering #266 independence to 1 would reduce it to 77.5. The narrow lead under the main weights justifies a cheap feasibility screen only. If its independent set fails, prefer #229 for a specimen-level counterexample search after a new review. No automatic progression.

## Five finalists

The [protocols](../protocol.md) give the original evidence, prior studies, unresolved questions, proposed analyses, statistical and negative controls, and publication contribution for each finalist. The [data register](../datasets/manifest.md) records independent leads and counterexamples to apparent independence. The [execution and budget table](execution.md) covers every ranked entry.

| Candidate | Most useful possible negative result | Why it ranks here |
| --- | --- | --- |
| #266 | The reported peak comes largely from taxonomic weighting or annotation choices. | A fixed numerical test can be challenged with light public data. A large enough independent pair list remains the key risk. |
| #229 | An intact, overlooked repair gene is recovered. | One positive could change the conclusion. Demonstrating loss requires much higher coverage across several groups. |
| #49 | Putative joins vanish in independent molecules at normal coverage. | A separately collected moth is identifiable. An absence may still reflect individual variation. |
| #273 | Equally optimized gene sets do just as well. | Particularly informative about selection bias, though few new evolutionary events may remain. |
| #290 | Shared founding mutations reappear after removing circular filtering. | Strong relevance to research quality. Four unrelated tumor origins cannot be certified from genetic groups alone. |

## Reserves

Each case below is paired with public source data, the unresolved alternative and a possible contribution. All numerical observations come from the linked dossier. Model and resource decisions are in [execution](execution.md#resources).

- **[#152 v4](https://conjectures.claude.com/data/c/152/v4/page.json) · maternal duplications.** Among 78 events in hotspots, 41 were assigned to mothers and at most four to fathers. Even 41/78 is a numerical majority if all assignments are right. It is far less striking than 41 among roughly 45 assigned events and gives no allowance for errors. Reconstruct the map from gnomAD 4.1.1 and the [Icelandic table](https://zenodo.org/records/14025565). Compare family-stratified odds inside versus outside hotspots with opportunity, repeats and missing-parent sensitivity. A separate [Korean table](https://doi.org/10.1186/s13073-024-01385-6) lacks parental origin. [Palsson et al.](https://doi.org/10.1038/s41586-024-08450-5) supply source data and [other long-read families](https://www.nature.com/articles/s41467-026-70342-1) are a potential comparator subject to access and count checks. A tracing-bias paper is realistic. No adequately powered independent public parent-assigned set was verified.
- **[#63 v3](https://conjectures.claude.com/data/c/63/v3/page.json) · unusual transfer RNA neighborhoods.** One set yielded 78/117 versus 236/4,842 nearby extra enzyme genes. Discovery motifs, shared genomic islands and [intron-containing relatives](https://doi.org/10.1128/msystems.01536-25) could explain enrichment. Reassess existing GTDB 232 calls and annotated neighborhoods using genus-blocked, island-matched comparisons in a subsequent nonoverlapping release. Rare positives limit power. A revised prevalence estimate could be useful. RNA maturation and biochemical pairing remain open.
- **[#25 v4](https://conjectures.claude.com/data/c/25/v4/page.json) · LINC03112.** Among 706 intact nonprimate sequences 595 encode the same predicted peptide. Rodent ribosome footprints favor the proposed reading frame more clearly than human or monkey data. [Prior work on conserved short frames](https://doi.org/10.1038/s41598-020-73307-6) limits novelty. Compare whole-genome mapping with the original short matches in SRP264878 and SRP328685. Score competing frames, initiation sites and matched short transcripts in reserved human studies. Regulatory conservation and overlapping translation could explain the pattern. A frame correction could be publishable. Stable peptide production and function remain unresolved.
- **[#177 v1](https://conjectures.claude.com/data/c/177/v1/page.json) · DNA composition boundaries.** In draft genomes 42% of long repeat-free gaps at order breaks showed a rise in G-versus-C imbalance versus 23% elsewhere. Start with GCA_045613865.1 and the reported four strains. Compare [cumulative skew](https://doi.org/10.1093/nar/26.10.2286) at matched boundaries in independent long-read assemblies, controlling for contig ends and foreign segments. A corrected assembly-artifact map is feasible if additional strains exist. No proof of new replication origins.
- **[#155 v1](https://conjectures.claude.com/data/c/155/v1/page.json) · algal protein ancestry.** Eleven of 13 models have introns and three of four overlapping trees favored the proposed placement. Reduced amino acid alphabets did not exclude an alternative. Compare EukProt v3, Polarella contigs and new independent algal genomes with conserved-neighbor checks, alignment perturbation, heterogeneous evolutionary models and tests of alternative trees. [Earlier Argonaute phylogenies](https://pmc.ncbi.nlm.nih.gov/articles/PMC12477606/) make a corrected classification meaningful. Contamination and fast evolution remain alternatives. No enzyme function follows.
- **[#296 v3](https://conjectures.claude.com/data/c/296/v3/page.json) · invertebrate gene movement.** Reported displaced, intron-poor fractions reach about 90% in glass sponges and 87% in arrow worms. Newer work on [gene relocations](https://doi.org/10.1093/gbe/evag251) and [arrow worms](https://doi.org/10.1038/s41586-025-09403-2) narrows the claim. Use GCA_024704765.1 and GCA_965153355.1 for reproduction, other chromosome assemblies for transfer. Compare matched retained and displaced genes with ancestral intron reconstruction and threshold sensitivity. DNA rearrangement followed by intron loss gives a rival history. An association atlas is stronger than an inferred unique mechanism.
- **[#235 v1](https://conjectures.claude.com/data/c/235/v1/page.json) · mite DNA copying.** A scan of 96 genomes and 202 RNA runs failed to establish a native POLE1. Test both protein halves, taxonomic assignment and genomic neighborhoods in unfiltered reads and new mite assemblies, retaining disputed Blomia hits and tick controls. [Mite genome reduction](https://doi.org/10.7554/elife.56689) and aggressive contamination filtering motivate a missing-gene audit. A native intact copy is decisive for its species. Absence cannot tell which enzyme copies DNA.
- **[#161 v2](https://conjectures.claude.com/data/c/161/v2/page.json) · X11 ancestry.** A reported internal reanalysis moved the support difference from −3 to +24 across choices. Mixed organisms can mimic deep ancestry. Recompare SRR35786808/07 with nonoverlapping environmental surveys, established [Asgard trees](https://doi.org/10.1038/s41586-025-08955-7), alternative alignments and simulated long branches. A methods critique could be consequential. Without linked markers from a single organism, confident placement is premature.
- **[#289 v2](https://conjectures.claude.com/data/c/289/v2/page.json) · fish hormone genes.** About 800 fish genomes and pooled DNA across 22 lanternfish genera supported a missing LHB gene. Related FSHB was also underdetected. Re-examine SRP313821 and GCF_963280865.1 with synteny (conserved neighboring genes), translated searches and blinded recovery of divergent retained genes in new fish assemblies. [Duplicated hormone receptors](https://doi.org/10.1371/journal.pone.0135184) complicate functional inference. A corrected gene-loss map could be useful. Nonpituitary RNA cannot settle hormone production.

## Independent investigations and novelty limit

Searched 19 December 2026 by catalog number, claim-specific terms and “Claude Conjectures”, then by organism, locus or method without the brand. Included web-indexed literature, preprint and repository results, catalog bibliographies, selected Crossref and PubMed records and source archive metadata. Additional targeted searches for #229 and #290 covered GitHub, bioRxiv and Zenodo. The catalog was two days old. No independently completed post-release adjudication was located for these 14 entries. This is a limited search result, not a priority claim. An [external catalog digest](https://ben-tenoever.github.io/grants/conjectures.html) lists topics. Listing, reporting an ongoing investigation or reanalyzing the same archive supplies no independent biological observations.

The most direct prior challenge is #290, where multiple sources were already distinguished and the dossier also reports an IDEXX observation. Treat that last account as secondhand. For #161 and #289, checks described inside the dossier remain source evidence even when called independent there. Prior papers linked throughout are background, related tests or reused inputs as indicated. Before registration repeat searches including synonyms, dataset IDs, Europe PMC, preprints, conference abstracts and repository release dates. Record queries and exclusions, inspect supplements and competing claims, cite priority and revise the research question if already answered.
