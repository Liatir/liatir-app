# Conjecture 304 · masked eligibility results

21 December 2026 UTC · [Pilot record](../../../.context/history/claude-304-2026-12-22/claude-304-pilot.md) · [Liatir workflow](../pilot/304/README.md) · [Validation and run history](../validation/304-pilot/README.md).

**Recommendation. Proceed to a separately authorized structural review with the substitution outcomes still hidden.** The 76 candidates with multiple annotated segments occupy 76 different positions and have 73 source gene labels. This removes one immediate concern about concentrating the inventory in just a few genes. It leaves the number of eligible, independent folded RNA regions unknown. No computational test of RNA editing, inheritance or the original 89-copy result took place.

## What Liatir measured

The inputs are the [Vienna v1.1 release](https://ftp.1000genomes.ebi.ac.uk/vol1/ftp/data_collections/1KG_ONT_VIENNA/release/v1.1/) annotation and index. Liatir reproduced the three aggregate annotation counts reported by [Schloissnig, Pani and colleagues](https://doi.org/10.1038/s41586-025-09290-7) in the released data. The [first run](../validation/304-pilot/inventory.json) and [second run](../validation/304-pilot/replay.json) produced identical files in separate workspaces.

| Filter or count | Insertion relative to CHM13 | Variable reference copy | Combined |
| --- | ---: | ---: | ---: |
| Processed copy annotation (PSD) | 203 | 89 | 292 |
| Distinct positions within class | 201 | 89 | 290 |
| Distinct parent labels | 187 | 87 | 270 |
| One annotated hit | 127 | 89 | 216 |
| At least two annotated hits | 76 | 0 | 76 |
| Multiple hits, simple parent label, literal allele, PASS | 76 | 0 | 76 |
| Distinct positions in that subset | 76 | 0 | 76 |
| Distinct parent labels in that subset | 73 | 0 | 73 |

The five most frequent labels cover eight of the 76 retained positions. Seventy labels occur once and three occur twice. The original observation that five parents supplied 41% of the reported A-to-G changes uses a different outcome and denominator. Low concentration of positions says nothing yet about concentration of changes. All 292 carry PASS and a syntactically simple parent label. There were no missing or unparsable hit counts, dual class labels or multi-allelic records among those 292. Two excess insertion records share class and position with another record, outside the 76. Whether those represent alternate alleles, related events or repeat calls remains open.

**A consequential asymmetry.** Every reference copy had one annotated hit. A filter requiring two or more would remove that entire class. Analyze the reference and insertion classes separately. Do not treat the absence of multi-hit reference labels as biology or discard all 216 one-hit candidates permanently. The [software inspection](../datasets/304/README.md#vienna-release) shows why the annotation can count alignment fragments. A hit count cannot certify distinct exons or splicing.

## Checks and boundaries

- Both files passed in-app size and MD5 checks against the [producer manifest](https://ftp.1000genomes.ebi.ac.uk/vol1/ftp/data_collections/1KG_ONT_VIENNA/release/v1.1/1KG_ONT_VIENNA_manifest_20241216.tsv). The 161,332 rows agree with the position index on all 23 indexed sequences, including per-sequence totals. The check did not test random-access offsets.
- Eight columns, no individual genotype columns. The file exposes ITYPE_N, DTYPE_N, SRC_GENE and NB_EXONS. SVTYPE was absent. The two annotation keys determine class and no second type field corroborates that decision. The first chromosome length is consistent with [CHM13](https://genome.ucsc.edu/cgi-bin/hgTracks?chromInfoPage=&db=hs1). The reader did not recognize an explicit reference or assembly tag. Verify the exact coordinate system before comparing sites across references.
- The literal-allele flag means a multi-character alphabetic field in ALT for insertions or REF for deletions. No bases, alleles, exact coordinates, gene names or genotypes were emitted. A present field cannot establish completeness or accurate ancestry. No RNA folding, donor matching, alignment, edit scoring or variant calling was performed.
- Execution used Liatir 1.2.0 on local Linux under WSL2 with a study-specific Node .lia Plugin. Four logical CPUs allowed. Commands took 31.53 and 31.43 seconds, including startup and result handling. The Plugin measured 1.78 and 1.80 seconds with peak process memory of about 160 and 159 MiB. Whole-application peak memory was not measured. About 597 MiB of local cache including the application package and extraction, plus under 1 MiB of isolated app data at the time checked. External compute cost €0.

## What the result justifies

The opportunity is to determine whether a signature attributed to RNA editing generalizes across independently established histories. The present result is a reproducible resource inventory. It is insufficient as a stand-alone claim of scientific discovery. The 89 variable reference copies are unrelated as a selection rule to the 89 candidates in [Conjecture 304](https://conjectures.claude.com/genome-gazing/304). Identity and overlap remain unresolved.

In a later stage, check whether the multi-hit records contain genuine splice junctions and the relevant folded regions. Audit the one-hit group for missed positives and check whether the class asymmetry reflects ascertainment. Reconcile flanks across references, gene families, source exposure and carrier evidence. No new sample or family can enter the independent test until those checks pass. Keep the primary endpoint hidden and use the [preliminary calibration and stopping criteria](304-feasibility.md#interpretation) before a full study. Recheck direct competition first.

Credit the 1KG-ONT project, IMP Vienna and the sample contributors under the [data reuse statement](https://ftp.1000genomes.ebi.ac.uk/vol1/ftp/data_collections/1KG_ONT_VIENNA/README_1KG_ONT_VIENNA_datareuse_statement.md). See the [requested preprint citation](https://doi.org/10.1101/2024.04.18.590093) and the [published study](https://doi.org/10.1038/s41586-025-09290-7). No release, external contact or publication.
