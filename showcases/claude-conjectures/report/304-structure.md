# Conjecture 304 · structural eligibility in Vienna

21 December 2026 UTC · [Prospective rules](../validation/304-structure/lock.md) · [Liatir pipeline](../structure/304/README.md) · [Evidence and limitations](../validation/304-structure/README.md) · [Decision](../../../.context/history/claude-304-2026-12-22/claude-304-structure.md).

**Stop the proposed independent test in this panel.** Only one of the original 76 records and one of the 216 excluded records showed both an exact splice boundary and support for two arms of a possible Alu hairpin in the same transcript. Neither record can be certified independent. No estimate of editing, transmission or effect size follows. Keep the outcomes masked.

The most useful lead is a possible selection bias in using a public annotation as a filter. Among 127 one-hit insertions, 21 carried a reference splice boundary and 19 carried at least two in consistent order. Establishing how frequently this reflects genuine additional RNA copies would require a separate validation study. A high-impact paper on inherited editing is unsupported by this panel.

## What was measured

The [pilot](304-pilot.md) reproduced the aggregate annotations in [Schloissnig, Pani and colleagues](https://doi.org/10.1038/s41586-025-09290-7). This follow-up searched the released copy strings for uninterrupted matches spanning a junction between adjacent exons in a mature [GENCODE 44](https://www.gencodegenes.org/human/release_44.html) transcript of the named parent. It then tested for inverted Alu fragments capable of pairing in that transcript and for matched stretches on the two arms in the copy. A second screen allowed other inverted sequences. No individual calls were available.

[Run 1](../validation/304-structure/structure.json) and [run 2](../validation/304-structure/replay.json) agree byte for byte. Counts are records unless indicated. Rows overlap and do not form a cumulative funnel. The two insertion columns are relative to CHM13. A variable reference copy is represented by a deletion.

| Observation | Multiple hits, insertion | One hit, insertion | One hit, reference |
| --- | ---: | ---: | ---: |
| Input records | 76 | 127 | 89 |
| Distinct positions | 76 | 125 | 89 |
| Exact source labels | 73 | 116 | 87 |
| Single shared leading anchor and literal sequence | 74 | 117 | 83 |
| Exact source name with usable transcript | 72 | 119 | 88 |
| Both flanks mapped reciprocally | 69 | 115 | 81 |
| Mapped gap within 25 bases of zero | 69 | 115 | 1 |
| Overlap with annotated duplicated block | 4 | 9 | 7 |
| Insertion passing site and map exclusions | 65 | 103 | 0 |
| At least one junction, 12 bases per side | 60 | 21 | 0 |
| At least one junction, 16 bases per side | 60 | 21 | 0 |
| Distinct source labels with strict junction | 57 | 20 | 0 |
| At least two consistent strict junctions | 53 | 19 | 0 |
| Strict junction and clear insertion map | 52 | 16 | 0 |
| Junction also matches another gene outside the pseudogene set | 4 | 6 | 0 |
| Junction also matches an annotated pseudogene | 9 | 13 | 0 |
| Parent with an Alu pair in any model | 16 | 29 | 17 |
| Alu pair in a junction-supported transcript | 12 | 4 | 0 |
| Best supported copy has exactly one Alu arm | 1 | 1 | 0 |
| Both Alu arms supported in a single model | 1 | 1 | 0 |
| Both arms in every junction-supported model | 0 | 0 | 0 |
| Both arms in the alternative screen | 1 | 1 | 0 |
| Both arms in either screen | 1 | 1 | 0 |
| Both Alu arms after local map and sequence exclusions | 1 | 0 | 0 |
| Also has an assigned, unshared HGNC group | 0 | 0 | 0 |

## Interpretation

- **Spliced structure.** The one-hit label would exclude 21 of the 81 insertion records with strict junction evidence. The shorter anchor has the same aggregate yield. Thirteen of those 21 have at least one match to a pseudogene transcript. Six have a competing gene match. Categories can overlap. The [SVAN annotation implementation](https://github.com/REPBIO-LAB/SVAN/blob/7b97325a1f753099d075cc30ce349b63eaf4d10e/SVAN-INS.py#L928-L991) counts chained hits. The paper describes 216 copies as monoexonic. A different transcript release, a short repeated sequence, an unspliced alternative transcript or secondary DNA duplication could account for apparent disagreement. These counts do not establish an error in the paper or 21 new events.
- **Two-arm bottleneck.** Only two insertion records met the paired-arm screen before exclusions. The broader search picked up the same two records, as shown by the union count. This does not establish that the same bases paired. Neither result was stable across all compatible transcript models. The one-hit lead passed the site and competing-gene checks, then failed the pseudogene exclusion. The other passed local filters, with no established unshared group assignment. HGNC groups include functional relationships and incomplete coverage. They cannot establish ancestry.
- **Build and independence.** Lengths on all 23 observed chromosomes match [hs1](https://hgdownload.soe.ucsc.edu/goldenPath/hs1/bigZips/). The [Vienna release](https://www.internationalgenome.org/data-portal/data-collections/1kg_ont_vienna/) and the [UCSC track](https://genome.ucsc.edu/cgi-bin/hgTrackUi?db=hs1&g=lrSv1kgOnt) support the assembly choice. Of 81 reference calls with mapped flanks, 80 have a positive target gap above 25 bases. Gaps do not identify their contents. Coordinate consistency alone cannot resolve the originating insertion or exclude a copied DNA block. The [source](https://conjectures.claude.com/genome-gazing/304) does not identify the full discovery set, the 89 original loci or the 14 dominant parents. No family has passed clearance. The original observation included partial arms. This two-arm exercise has a narrower target.
- **Sensitivity.** The exact matching rules favor intact sequences. Divergence, editing itself, errors, incomplete alleles or using the wrong transcript can erase anchors. Identical short words can occur in unrelated copies. Neither reference class nor the artificial examples provide a calibrated negative population. Zero strict junctions among the 89 reference records cannot resolve why the annotation classes differ. No biological absence follows from any failed screen.

## Publication decision

Do not open outcomes or claim a replication. An independent test would require a much larger panel with family and event clearance, read-backed insertion boundaries, inherited status and calibrated detection. The most defensible follow-up to consider separately is a blinded audit of one-hit annotations using matched gene models and independent assemblies, with DNA duplicates as controls. Its novelty and publication value depend on how often a verified classification difference changes scientific conclusions. No such audit has been authorized. No paid resources, contact or release.

Credit the 1KG-ONT project, IMP Vienna and the sample contributors under the [data reuse statement](https://ftp.1000genomes.ebi.ac.uk/vol1/ftp/data_collections/1KG_ONT_VIENNA/README_1KG_ONT_VIENNA_datareuse_statement.md). See the [requested preprint](https://doi.org/10.1101/2024.04.18.590093) and [published report](https://doi.org/10.1038/s41586-025-09290-7).
