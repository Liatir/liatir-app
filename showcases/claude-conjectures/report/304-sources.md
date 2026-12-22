# 304 · source update and physical controls

22 December 2026 UTC · [Record of checks](../validation/304-sources/README.md) · [Control candidates](../datasets/304-sources/controls.csv) · [Checklist](../../../.context/history/claude-304-2026-12-22/claude-304-sources.md) · [Earlier selection study](304-development.md)

**Decision. Deprioritize a general #304 replication.** The [live case page](https://conjectures.claude.com/genome-gazing/304) now says “Grant in review”. A grant application and a public audit make the broad question a poor fit for a low-competition project. This update identifies neither a funded award nor the proposed work, investigators or progress. A narrower comparison of how studies count repeated copies remains conditional. No study sequences or human substitution outcomes were analyzed here.

## What changed since the previous check

The earlier public-page request at 02:19:28 UTC on 22 December preceded the [v2 release](https://conjectures.claude.com/data/c/304/v2/page.json) at 02:57:11 UTC. The [index](https://conjectures.claude.com/data/index.json) at revision 1797908293 lists version 2, status conjecture and an active-work flag. The only new content block is the grant notice. The original 13 blocks and six file entries after normalizing version directories are unchanged. Keep the original [v1 catalog](../datasets/catalog.csv) as a dated snapshot. The [program announcement](https://www.anthropic.com/conjectures) describes grant applications. It does not disclose the scope of this particular application.

The [Pond audit](https://spond.github.io/CV.js/blog/2026-12-20-human-retrocopy-inherited-adar-edits-conjecture-304.html) is unchanged by digest. The public source search again found no complete lists linking the reported 89 and 1,564 copies to transcript versions, counted positions, exclusions and weights. There is no verified intersection size. A parent name, an RNA archive identifier or a shared reference is insufficient to identify an insertion. The [previous arithmetic bound](304-development.md#what-the-public-numbers-constrain) still applies under its stated assumptions.

## A particularly relevant family

The audit names **CIC** among its five leading parents and separately discusses a 24-copy CIC group in its duplication analysis. [Lee, 2026](https://doi.org/10.1186/s13100-026-00394-z) describes an RNA-derived copy named CICP12 near the end of SEPTIN14 and evidence that the larger DNA region can spread by duplication. The study also places the annotated CIC-related loci in duplicated regions. This is a concrete challenge to equating the number of genomic locations with the number of original copying events.

The Lee paper was indexed in our [earlier title screen](../validation/304-methods/screen.csv) under MED:41699652. We had missed its relevance to this particular family. Its preprint and article should not be treated as independent corroboration. The study provides a reason to challenge assignments. It does not prove that CICP12 was counted by either analysis or that every CIC copy descends from one event. The public audit already considered duplication. Merely flagging CIC would have little novelty.

### Why exact coordinates matter

The [supplement, Figure S1](https://pmc-oa-opendata.s3.amazonaws.com/PMC13015009.1/13100_2026_394_MOESM1_ESM.pdf#page=1) and two public annotation sources describe different intervals. Values below are on chromosome 7. Figure values are transcribed as printed. Database coordinates are displayed as one-based inclusive intervals. [Source ledger](../datasets/304-sources/cic-locations.csv).

| Record | GRCh38 | T2T-CHM13 |
| --- | --- | --- |
| Lee Figure S1, CICP12 | 55,794,034–55,798,876 | 55,958,254–55,959,097 |
| [NCBI Gene 100420224](https://www.ncbi.nlm.nih.gov/gene/100420224), RS_2026_11 | 55,797,996–55,798,826 | 55,958,217–55,959,047 |
| [GENCODE v44 pseudogene annotation via UCSC](https://api.genome.ucsc.edu/getData/track?genome=hg38&track=wgEncodeGencodePseudoGeneV44&chrom=chr7&start=55794033&end=55798876), ENST00000455801.1 | 55,798,034–55,798,876 | Not queried for this annotation |

On GRCh38 the figure starts 4,000 bases before the GENCODE transcript and ends at the same coordinate. A zero-based versus one-based start cannot explain that difference. The [author's projection code](https://github.com/genoevo7/propagation-of-processed-pseudogene-annotation-T2T/blob/12f00027589107b473a38130fa8708756b8579ba/blocks_locus_dispersion.py) also describes a larger hs1 window. That window has a different purpose. A gene, a transcript, a copied block and the actual insertion can have different boundaries. Version differences, feature definitions and a transcription issue remain possible. Do not silently substitute one interval for another or infer an error in the reported editing rates.

## Which materials can check origin?

- **SKA3 is the best first positive control to investigate.** [Abyzov et al., Figure 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC3847774/#F1) report experimental support for an insertion shared by a father and daughter, absent in the mother. [Schrider et al.](https://doi.org/10.1371/journal.pgen.1003242) place an SKA3 copy within DDX10. [Feng and Li](https://doi.org/10.1093/molbev/msab062) describe a chromosome 11 SKA3 copy in a phased assembly and support for its transcript structure. Match **both physical junctions** and reconcile the samples before treating these as measurements of one event. Family transmission of an insertion would not demonstrate transmission of a particular RNA edit.
- **SMAD4 checks duplicate counting.** [Watson et al.](https://pubmed.ncbi.nlm.nih.gov/28867604/) report five carriers with the same insertion in SCAI on chromosome 9 and experimental junction evidence. Treat as one candidate ancestral event. The shortened ends may exclude the relevant arms. This checks how a method counts repeated observations.
- **Secondary duplications need their own control.** [Khurana et al., Table S6](https://doi.org/10.1093/nar/gkq587) provide candidates where a processed copy may have spread as part of a larger DNA segment. These legacy Build 36 calls require reciprocal mapping of both flanks and independent origin evidence. A genuine processed sequence inside a duplicated block is a difficult negative for a *new* RNA-copying event. Keep ambiguous histories unresolved.
- **Generic family and assembly catalogs have narrower uses.** The [HGSVC3 study](https://doi.org/10.1038/s41586-025-09140-6) describes mobile element classes and points to external files in Tables 31–33. The [CEPH 1463 study](https://doi.org/10.1038/s41586-025-08922-2) provides insertion coordinates in Table 6. The spreadsheet labels do not establish which insertions came from a processed gene, their historical parents or whether a specific edit was transmitted. No person-level calls were reviewed. Neither catalog provides a ready-made set of independent positives.

## Investment decision

**No paid computation recommended at present.** The most important missing evidence is the original event membership and the historical origin of duplicated copies. Neither is supplied by another run of the existing detector. The available materials justify a small, masked feasibility check on real published controls if the scientific question is broadened beyond #304. They cannot establish how common the observed failure modes are. These named examples are known development leads and must remain outside a sealed evaluation.

1. For direct attribution, first secure the [minimum source fields](../datasets/304-sources/README.md#minimum-source-fields). Both lists are needed to explain the actual difference. A single list permits a sensitivity analysis on that population. No contact or data request was sent.
2. A distinct methods study could test whether counting each original insertion once changes inference across families. Before a larger investment, require a credible path to independent origin labels, unresolved cases and genuine alternatives. Try the SKA3 junction comparison and a carried-block challenge in Liatir only under a separately scoped biological plan. A failed match is unresolved. A known family must not be used both to tune and certify the method.
3. If there is no route to matched events or independent labels, set #304 aside for the publication objective. Reassess the alternatives on the same criteria. No newly established priority, error rate, validated inheritance or publication claim follows from this review.
