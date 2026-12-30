# Study 60 · controls and timing only

27 December 2026. [Plan and progress](../../../../../.context/state/roadmap/claude-60-animals-enzymes-and-rna.md).
The controls, denominators, timing runs and stopping rules in that plan apply in full. These additional choices are fixed before requests. The first stage can read publications and archive descriptions only. It cannot run any of the later tests.

## Shared order

1. Check changes since the 27 December review and its gaps. Archive Europe PMC and OpenAlex responses to targeted queries, the current conjecture, the public audit revision and relevant original reports. Compare organisms, datasets, question and event definition. A matching answer on the same material stops that discovery before any replay. A failed retrieval never counts as an empty search. Keep non-public results out of the repository.
2. Resolve record versions, specimen and strain aliases, releases and overlaps. Freeze lists before opening sequence data. Missing or conflicting identity excludes an observation from independent evidence. Keep trials out of C even when the trial fails. Do not rank any bdelloid or count RNA at target places. No prediction jobs.
3. For each point, keep the evidence by run, including failed requests. Check every retrieved file against the archive checksum when available, record SHA-256 and independently recount the deciding numbers. Never proceed from a failed control to its trial. For each timing run report elapsed time, memory, disk, successful and excluded inputs and cost including overhead. Never use a trial to make a species, enzyme or expression claim.

## Other animals

Use the four worm projects, the published ciliate and capped-break material, SRR35653256, SRR27483171, both named Pilatobius controls and the original water fleas in the plan. No substitute species. Audit the original 411-species denominator separately from any refreshed list. A new search with a similar total cannot identify the original ten by subtraction. Require explicit physical specimen, life stage, copy number and usable independent coverage. Pools, duplicate releases, inseparable copies and uncertain specimens are technical material only.

Keep the published [single-animal filters](../single-animals/README.md#rules). A control pass requires at least 47 of the original 58 under the old detector, both forms at each unambiguous positive reference pair in the labelled mixture, no false full calls in any planted trap or documented capped break and no unexplained full control signal. Report every unavailable control. For the added rule normalize identical boundary letters to the leftmost equivalent deletion. Lock 35 bases outside each end on the same copy. Both anchors must be unique in the relevant assembly, in either orientation. Require the uninterrupted 70 bases in the original short-form molecules and the same anchors enclosing the fixed piece in the intact ones. Reject ambiguity including competing non-equivalent boundaries, non-ACGT letters, gaps, unmatched bases or clipping at the junction. Count original molecules once and reapply all copy, reach, support and proportion filters. Report exact retention separately.

B1 order is ERR12033965, SRR32862142 with SRR31644288, SRR30785884 with SRR30172105. Check SRR27957044 for depth only first. Require the plan's specimen and copy checks. Use the existing rotifer benchmark if no new pair qualifies. Report planted recovery at each observed depth and error level, after every filter, with missed sites included. No expansion without a powered pair and passing controls.

## Candidate enzymes

Before the benchmark, issue the accession and version lock separately, including reference proteins, families, structures, relatives, ordinary mobile elements, incomplete copies, length-matched unrelated and repair controls. Resolve the control identities from primary reports and UniProt. The scorer sees anonymous gene IDs, sequences, coordinates and structures only. Withhold the answers from reference selection, remove the tested species and any reference at least 90% identical over at least 80% of either sequence. One longest complete isoform per gene, then lowest stable accession. Retain the longest fragment if none is complete. List alternatives.

For each family in the lock, add the following points. Use the highest family score in each list. Missing evidence scores zero and is explicitly flagged. No imputation or renormalization.

| Evidence | Points |
| --- | ---: |
| HMMER independent domain E value at most 1e-5, covering at least 60% of the locked core profile | 3 |
| At least 80% profile coverage and all required domains in reference order, no internal stops or truncated required domain | 2 |
| Foldseek search of every available structure, independent of sequence hits. E value at most 1e-4, both aligned fractions at least 0.6, mean predicted confidence at least 70 in the aligned model region, or experimental reference | 3 |
| Reciprocal best hit in two different listed relatives, at least 60% coverage both ways and retained domain order | 2 |
| Over half the coding bases inside a Dfam mobile element on the same contig | −2 |

Keep repair and cutter panels separate. Rank by descending score with ties at the last position, including all genes in the denominator. Require all three cutters in the first five of their respective whole proteomes, with a positive score, and report Ku80c separately. Publish failures and false leads. Missing fair comparison, a missed cutter or a recount disagreement closes the ranking. Never tune on these controls. For B2 fix two disjoint panels of 100 by accession order before timing. Use one confident existing model per gene for the first, 50 missing and 50 low confidence for the second. Insufficient controls stop that comparison. Count failures in the denominator. Estimate gaps only by catalogue coverage.

## Segment RNA

Reconcile both inventories and the eight named collections including all 16 Rob1 records. Unknown independence or exposure excludes a contrast. Rebuild the 543 confirmed and 600 ordinary places with the founding long reads and initial short reads, retaining both forms. Require exact agreement on identities as well as counts. No gene call from an open reading frame alone. Separate complete interior, edge, spliced-around, DNA carryover, read-through, repeated and short-end controls. Require all unambiguous high-abundance positives in the correct class, no false interior or end call on the respective negative controls, and recovery of known expressed and short-RNA controls. A failed class stops the corresponding test.

B3 uses SRR7962068 and SRR27129953 only, permanently excluded with their duplicates. Blind the intervals and suppress locus-level outputs from real libraries. The two short libraries are reserved, use only simulated reads at their published lengths and volumes. Measure recovery at 1, 2, 4, 8, 16, 32, 64 and 128 planted fragments per class in 100 replicates each. Report the lowest level with at least 95 correct replicates there and at all higher levels after all exclusions. Report false matches separately. Count fragments once and keep matched, shuffled and ordinary controls separate. No usable complete genes stops the gene question independently of the short-RNA question.

## Source review on 27 December

Read [the run register](evidence/catalogue/runs.json), [requests and response hashes](evidence/catalogue/sources.tsv), [specimen screen](evidence/screening/index.json), [Rob1 aliases](evidence/screening/rob1-roles.tsv) and [shared RNA records](evidence/review/rna-shared.tsv). The requests include errors and a challenge page from Edmond. A successful HTTP transfer alone is insufficient. The [control membership](evidence/accessions/index.json) and [version comparison](evidence/versions-check/index.json) are checks of identity. [Catalogue links](evidence/catalogue/index.json) cover six reference sets, excluding A. vaga. The 13,153 entries without a model link out of 326,217 entries are an estimate of the catalogue gap. Cross-references cannot establish usable confidence or the need for a new prediction.

No matching report was identified in the targeted searches for our precise single-copy comparison, our locked ranking or the transcription of genes entirely within those rare segments. This cannot establish priority. Anthropic already reports two forms, lists RNA and discusses possible cutters. The independent audit reports 760 events at 756 positions. The inspected public summary does not identify those sites or give the inputs needed to compute overlap. The water flea lines are unspecified in the conjecture. The proposed Daphnia pair has conflicting labels. Auanema is labelled mixed, Eurytemora is an explicit pool and the bees are male with no evidence of two distinguishable copies. No new animal reads selected.

The source stages run in an exported build copy on Linux. Use the groups in order, waiting for each row before the next. The first four groups run from [run.sh](run.sh). Use [groups.sh](groups.sh) with the same evidence directory, the absolute path to the imported bundle and the group names for the remaining rows. Give a fresh profile to each run. Historical bundle revisions and times are in the [research report](../../../../../.context/state/roadmap/claude-conjectures.md#source-checks).

1. common animals enzymes rna
2. prior-details animals-archive enzymes-archive rna-archive
3. animal-links rna-links
4. review identities screen
5. versions specimens
6. sizes
7. screening mapping
8. accessions
9. versions-check references
10. gaps
11. coverage

The [founding controls](dna.sh) use the previously published Single animals and Single eggs Plugins. Fetch only the four locked founding files and the versioned gene annotation. Check the original 58-place denominator with two implementations. Check the identities of the 543 candidate and 600 control sites against the published locks and independently reconstruct eligibility. No trial or deciding RNA is read in these stages.

## Complete control releases

Use f3ece508 groups `landmarks alternatives` on the saved source records. [Candidate enzymes](../candidate-enzymes/src/index.js) stage `refseq` reads GCF_000141845.1, GCF_000165425.1 and GCF_000189635.1 and compares membership against the three original protein sequences with a [separate parser](../candidate-enzymes/verify.py). An organelle or partial list cannot represent the whole species. A near match requires 90% identity over 80% of the query for identity review only.

For new controls, run [controls.sh](controls.sh) from the exported pilot/60 directory with the Plugin folder name and the dependencies installed by dna.sh. Then use [trial.sh](trial.sh) with the absolute bundle path, display name, directory containing the sources and stage. Install the packages in the version list accompanying the records. The additional output directory must be new.

## Ciliate reference check

Use group `reference-pairs` after alternatives. Stage `pairs` in 60 Other animals uses [the three MIC and MAC pairs](../other-animals/pairs.py) as published reference sequences. The Edmond table was unavailable. These coordinates are reconstructed, so do not claim a match to the unavailable site list. Use primary alignments at mapping quality 30 or more, exact 35-base anchors unique in both assemblies, leftmost equivalent deletion of 100 to 10,000 bases. Take the first 32 sites at least 20 kb apart among the first 2,048 exact matches by MAC contig and position per species. Require both forms for each in a shuffled strand-labelled mixture and zero capped or interrupted controls. The second program reads both original references afresh. No animal conclusion from these controls.

For interrupted founding downloads run Segment RNA stage `resume` in the same root as dna, after the first two records verify and both partial downloads stop. Reuse complete ranges, reject truncated or misdirected transfers and verify size and MD5 again. Keep the receipt and failed attempts. Run [resume.sh](resume.sh) with the absolute pilot/60 path of the original build to launch the unchanged alignments.

## Technical reads

After a passing mixture, `ciliate-files` acquires only ERR6548140, SRR15687574 and ERR15934781. In the first four billion bases (including the last read) per run, test the 32 frozen pairs in both orientations for uninterrupted 70-base short joins, intact sequences and each intact boundary separately. Keep near alignments and boundary evidence separate from exact full matches. The short-insert CU428 and amplified MIC preparations differ from ordinary single-animal long reads. No absence inference.

Use `worm-files` for the six-chromosome CEW1 assembly and wild-type larval run SRR21641101 in PRJNA882448, and SRR27483171 for copy assessment. Use 18 exact bases in the TTAGGC repeat or its reverse complement beside a unique 35-base host match. Retain all supported chromosome ends, report internal matches separately and require zero exact internal calls there. Check sensitivity to missing chromosomes. Recount the earlier Pilatobius controls from their published single-animal records. No substitute for an unresolved original water flea. No trial animal reads in these stages.

For the recorded rerun use revision fb25ed94 stages `resume-parts`, `ciliate-files-resume` and `worm-files-resume` after closing the old transfers, with the original partial files and range ledgers. Pass the stage name as the second argument to resume.sh. Use source groups `panel-links`, then `project-links model-links rna-controls`. For `project-recount`, expose the published single-animals/results directory under the scratch root as published. Read the original decision file, never any unpublished test. Stages `raw` and `caps` require the corresponding verified transfers. For CEW1 inspect the strongest unique capped host anchor per chromosome side within 500 kb of an end, excluding the last 100 bases. Search every larval read for an adjacent 35-base distal match across a deletion in the locked size range, including reads with no cap. Count terminal sites within the reference orientation. Ambiguity or a missing end limits this control.

## Models for the control comparison

After the `replication` and `family-links` source batches, [catalogue](../candidate-enzymes/catalogue.py) and [its independent parser](../candidate-enzymes/recount-catalogue.py) identify linked control models by exact sequence. Freeze every distinct linked accession in the two [hashed tables](../candidate-enzymes/evidence/catalogue.json), version 6. Stage [models](../candidate-enzymes/models.py) retrieves these reference files only, before blinded comparison. Check the accession, exact amino acids and confidence locally. File presence alone is insufficient. No bdelloid model retrieval or prediction.

## Annotation check

The archived Single eggs lock omits segment letters. The failed historical preview 03c80977 has been retired. Use Segment RNA stage `annotation` on the fresh reconstruction only after its independent check passes. Require agreement with the published set on coordinates, lengths, types and all deposited fields, including raw counts. Verify the fresh observations contain the missing sequence. Reconstruct both forms with 500 bases each side where available. For a piece represented in the assembly use the annotated intact sequence and record whether it matches the discovered molecule. For a piece absent from the assembly use the discovered sequence and report complete exact matches elsewhere as ambiguous. Require unique 35-base outside anchors, a contained gene with an existing transcript and coding sequence, unambiguous translation from start to stop and no partial flags. Check containment again with bedtools on the original gene records. No coding prediction from unannotated sequence. A missing model cannot establish biological absence.

## Copy gate

Use a fresh exported root on Ubuntu 24.04 with the verified source archive under /data. Start an external receiver for the immutable archives from [export.sh](export.sh). Listen for completed checksum files, retrieve their matching archives over authenticated SSH, verify SHA-256 independently off host and acknowledge only successful copies. Verify a small test archive before running `bash showcases/claude-conjectures/pilot/60/follow-up/dna.sh recover`. [Recovery](recover.sh) uses the identical six paired references, the locked CEW1 and read checksums and the same three founding read files. Save original profiles' run records separately. Use the Single animals implementation restricted to SRR27483171 for the worm copy control. Scope stays at A.

In Source checks group `retrieval`, make the published request ledgers under evidence accessible at sources/frozen. Recover the exact RNA control records and check organism-specific bulk access to structural models. These requests contain no study sample reads. Require the previous checksums on restored element sequences. Use the actual reference assembly labels to confirm food and background sequences before any use.

After retrieval use `panel-restore` for the two exact UniProt tables and algal reference listing. For [the frozen version 6 control list](../candidate-enzymes/evidence/catalogue.json), verify both original table hashes before access checks. Test the first 128 distinct linked accessions in sorted order, one connection at a time, no more than one file each second. Stop on the first new rate limit or block. No retry series, rotating addresses, alternative versions or bdelloid queries.

## Exact molecules

Stage `traps` in 60 Other animals runs the unchanged site search on two planted positives (including an equivalent shifted boundary) and ten local traps. Include a third genotype linked to the piece, duplicate endpoints, a cap and a one-letter error at the join. Require exactly the two positives. Local traps do not estimate genome-wide power. For `exact` require a passing original detector first. Test every surviving match to any of the original 58 places before thinning. For a represented piece use the reference, for an absent one the locked discovery string. Normalize left and count the locked raw string once per original molecule. Require both 35-base anchors unique on either strand. Reassign copies among the exact voters and reject incompatible assignments, evidence of a third version, failed support, reach or retained-copy checks. All original exclusions still apply. Use the same rule to merge within 20 kb. Recount normalized placements, raw sequences, support, reach and spacing in a separate implementation, preserving the original 58 as the denominator. The added filter has no pre-specified minimum recovery. No new animal reads.

## Versioned control files

Use [serial.sh](../candidate-enzymes/serial.sh) with the verified access archive unpacked under /data. The first run reads the 128 saved files and no network data. For the other 61,021 entries in the frozen table use one request per 1.05 seconds or slower, serially, in groups of at most 1,024. The service limit stops retrieval. Preserve missing files and sequence changes. Check each local model with two parsers and require a verified off-host archive before the next group. The model confidence here is a file check only. The later scoring rule requires confidence in the aligned region. No ranking or target file retrieval.

## RNA positive controls

For source groups expressed and transcripts obtain public deposited A. vaga messenger sequences only (excluding computer-annotated RefSeq transcripts). Select the first three by versioned identifier with at least 400 bases, only ACGT, an unambiguous splice alignment to the reference and no overlap with locked places. Use known mobile-element controls Athena (DQ138287.1) and Avmar1 (DQ138283.1) as separate labels. Do not equate simulated fragments from published targets with recovery in an observed short library. No small-RNA library is accessible to these stages.

Stage `prepare` checks the frozen input hashes and alignments of the deposited transcripts (splice mode, mapping quality at least 30, at least 90% query coverage and an intron). Masking against the actual lock still follows. Keep the 155 RNA runs with their original aliases and prior-use flags. A count of sample identifiers is only an upper bound until the strain and independence are confirmed. Use E. coli K-12 and Chlorella variabilis NC64A plus the 88 mobile sequences as decoys. This covers selected sources of false matches only.

Use `trial-context` to resolve the 41 versus 61 sample discrepancy, and recover the original publication and supplementary index for the named small RNA controls. Only published controls may be extracted. Do not query target expression or open either reserved run.

## RNA discrimination

Run `assay` only after a checked reconstruction and control preparation. Exclude deposited mRNA overlapping the locked intervals and 500-base flanks. Compare the first three remaining spliced controls with 128 simulated reads each. Test artificial splice junctions inside, across and around a segment separately from unspliced DNA, transcription from outside, repeats, ordinary, matched and shuffled material. Include exact short reads across both ends, either orientation, and antisense fragments from Athena and Avmar1. The files are simulated. The 25 to 32 base inserts and 50-base reads use a stated synthetic adapter. Align against the actual genome plus decoys and artificial loci. Family recovery is separate from unique placement. Require one correct class for every high-abundance positive, at least four unique votes in it (multiple alignments required for repeat controls), no false internal message or end votes and an independent recount of alignment classes. An unspliced fragment alone cannot identify its source. In the trial use four fragments for the same detection rule, retain ambiguous reads only in the failure and repeat counts.

Stage `specimens` reuses the saved screen and file identities only. For each voucher, isolate or remaining sample ID in the refreshed 338, count nominal depth after duplicate files, preparation warnings, tissue, stage, copy-number evidence and labels suggesting high-accuracy reads. A pair with nominal depth and available fields still needs physical independence, confirmed copy number, measured accuracy and usable depth. This register cannot substitute for the unrecovered original 411 or change B1.

Group `specimen-detail` checks the remaining five species with multiple nominally well-described labels. Read the SRA preparation and study reports for the two adult insect pairs, the pair spanning life stages and representative strain records. No sequence download or B1 substitution. Exclude whole blood, unmatched accuracy, pooled or unconfirmed specimens from an approved comparison.

Stage `near` is a diagnostic after the exact counts. Hold the same read prefixes and 32 pairs per species. Map against both forms, allow at most 20% alignment error, no gap of 20 or more bases and require alignment spanning the whole diagnostic word. Exclude competing placements. Recount from text alignment operations. This is a permissive check of the preparation. Mapping to a limited panel cannot prove a full exact event, make up for a failed control or alter the raw counts.

Use `elegans-review` and `vaga-review` to reconstruct the depth and copy masks, third-version rate, candidate and ordinary site counts separately from the individual files, with run identities and timing. A failed stage or mismatched count stops that control. A worm without distinguishable copies is uninformative.

Group `panel-design` checks domain names and seed access for the reference lock, reviewed protein and mobile-element availability, Foldseek release, and the annotated comparison organisms. Check UP000683925 and UP000688137 for Paramecium, UP001701489 and UP001701514 for Tetrahymena. Do not rank genes or run remote comparisons. Exclude target species and near-identical sequences from profiles as well as structure references before any score.

Use group `reference-lock` for current Pfam release paths, 11-b853a93 release asset checksums, complete unlabelled relatives and a pool for an accession lock. Exclude all tested species and near-identical sequences by actual alignment. Do not rank any control until the lock is final and public.

## Rotifer timing fallback

With no eligible pair among the three specified trials, use the already measured SRR35653256 runs for physical costs. No additional biological input. Require checked original recovery, an independent exact recount, no unexplained full control signal, passed local traps, mixtures and capped ends. Include the worm even if it has no informative copies. Only then run `power-{20,30,40}-{low,high}`. These are sample sizes per chromosome copy. In each arm use the first 10,000 founding reads' lower or upper quartile of their mean per-base error probabilities from quality scores. Simulate substitutions at that rate with the seed in [power.py](../other-animals/power.py). Include 80 planted insertions (6% on either copy), 40 ordinary inherited sites, random positions of molecules, both strands and 1,000 spaced copy checks. Require the original discovery and spacing rules and exact raw support. Match within 50 bases. Report every missed site and false call. This tests recovery conditional on a correct assembly and substitution model. It cannot establish biological power in a second animal. Stop before any species claim or expansion.

Stage `seeds` checks the Pfam 39.0 seed archive against its release digest and the CPU-only Foldseek 11-b853a93 release asset against its published SHA-256. Extract PF13843, PF18758, PF07592, PF02735, PF03730 and PF03731 only. Verify each alignment membership count with a second parser. No profile searches or ranks at this stage.

Before any ranking, obtain both matching RefSeq annotations and genomes (assembly-files), four complete relative protein sets (relative-files) and the versioned Dfam sequences from the 51 piggyBac search results plus DF003575703 (element-files). Require release checksums on assemblies, taxon, identifier and member counts on relatives, and version and length on each mobile sequence. List missing inputs. No search in these three stages.

After the ordinary assay passes its independent check, use mask, blind-old and blind-new only for ordinary library timing. Mask each DNA position, including all controls and 500 bases each side, before indexing. Disable STAR alignments, junction output and unmapped sequences. Reject any position-level output. Check paired input counts against fastp and aligner aggregates. SRR7962068 and SRR27129953 are permanently excluded. This timing cannot support a gene claim, including if the gene question is closed for lack of an eligible complete model.

For a planned early handoff on the first serial server create an empty /data/v6-049 before that stage. The fresh-directory guard in serial.sh exits after saving and verifying group 048. Use a fresh directory on the next server with the identical bundle, access list and last checked group. Verify the archive before continuing at 049. An empty stop directory is never a completed group. A service block stops the entire acquisition.

The original exact run stopped at the independent reader before comparing votes. Use exact-audit to read the same four unchanged files from exact. Ignore absent sequence fields just as the alignment reader does. Multiple strings per molecule and contig must be exact reverse complements. Require one unambiguous placement in total and strict equality to the frozen vote set. Any mismatch stops B1. No rerun or selection of the original votes.

## Short RNA trial

Only after a passing short assay, run short-panel, short-one and short-two. Use no real short libraries. Generate exactly 8,632,279 and 13,152,441 reads of 50 bases including the synthetic adapter, random strands, 25–32 bases before the adapter. Use no sequencing errors. Background comes from chromosomes with the intervals and their flanks masked. This is a technical upper bound on sensitivity. No conversion to biological abundance.

Sample 100 eligible places of each kind with seed 600351. Require unique outside anchors, at least 100 interior bases and 100 non-ambiguous bases each side. Include the genome, both forms, food, microbes, repeats and artificial controls in the short index. Include only 24 flanking bases on the alternate form to avoid duplicating a complete 25-base word in the flank. Test interior and each boundary separately. Require one exact end-to-end alignment in either orientation, a unique 25-base word, a single class at a single position and four votes at the planted site. Verify the recovered counts independently using the Two forms word reader on the saved artificial alignments. Keep 100 replicates in each denominator at the eight specified doses. Use shuffled joins, ordinary differences, repeats, neighbouring reads and base-count matched sequences as separate controls. For the latter require the same length and fractions of repeated and unique 25-base words within five percentage points. Report unmatched exclusions. Any false calls or recount discrepancy stop expansion.

Before building the filtered reference profiles, make an anonymous gene set for each control with the same RefSeq protein release and coordinate archive. Verify GeneID assignments and longest complete isoform independently. A missing annotation or ambiguity in the chosen isoform must be resolved before scoring. The name key stays outside the scorer.

For the original SRR35653256 trial only, use measure-assembly and measure-map to time the original native commands with direct peak resident memory accounting. The outer CLI wrapper measures only its own process. Check input identity, read counts, assembly hash and mapped totals against the originals. Report file sizes at command boundaries and the largest single-process resident set. Do not recalculate sites. Estimate the full-server equivalent using the original trial durations and the price of rental three, separate from the bill shared across all three questions.

The profiles stage uses the public reference-lock tables in recorded order. For each of PF13843, PF18758, PF07592 and PF02735 take the first six distinct organisms with an available catalogue link and 200–1,800 residues, restricting PF18758 to single-domain labels and Ku to all three Ku domains. Drop unknown identifiers, both control species, and matches at 90% identity over 80% of either sequence using local BLASTP against all test proteins from both releases. Check both the seed segment and the current full protein. Build only on surviving sequences and publish their exact membership. This is a sequence exclusion check. Do not fetch any of the reference models while serial retrieval is active.

Resample the existing independently classified artificial fragments (with replacement, seed 600356) to estimate the conditional four-vote limit for known deposited messages, each splice class and the two mobile families at the same eight doses and 100 replicates. Keep read-through, unspliced, shuffled and ordinary controls distinct. Report these as repeated draws from the 128 controls per class, never as new independent biological material. Preserve raw aliases and condition or time codes for each run. Count possible sample IDs twice and leave contrasts unverified in the absence of matched DNA.

Group outgroup-files checks the manifests and protein releases available for the two named non-bdelloid controls, and a published ordinary mobile transposase from Trichoplusia. These are control identities, not scoring or a new candidate search.

Use outgroup-annotations for the six indexed Trichoplusia records and deposited gene sets for the two specified assemblies. Do not silently substitute another isolate or predict new structures.

Group outgroup-records follows the exact deposit, comparison paper and original mobile element accession. Compare the same sequence panel against the two named genome assemblies even when complete gene annotations cannot be authenticated. Keep such translated-genome alignments separate from whole-proteome ranks.

Use outgroups to verify both GenBank genome files against their manifests and sequence lengths. Verify the Zenodo release and its protein sequences against the genome before any direct use. Compare the original ordinary mobile protein J04364.2 to 6X67_C. Keep the 594-residue protein and the first 198 residues as a separate mobile and incomplete control, outside the reference profiles and proteome denominators.

Before any control score, run lock and publish both the complete panel digests and the held-out key. For each tested gene take up to ten nearest unrelated proteins within 5% of its released length in its own assembly using the fixed functional labels in lock.py. No substitution if fewer are available. Also list the first 20 partial, ordinary mobile and DNA repair entries in each release by accession where labelled. Use the independent ordinary moth control regardless of how many such entries are annotated. These labels remain outside the scorer. For Tpb1 the tested gene has only the documented shorter released model. Keep it as supplied for all comparisons, with a separate caveat about the missing 164 residues.

In aliases, test the original Brachionus scaffold names in the NCBI descriptions after removing only initial zeroes from numeric F identifiers. Require unique aliases, valid coordinates and exact CDS translation. Only exact proteins can be used, with the original 17,419 reported.

## Control sequence comparison

Retain the empty Paramecium RefSeq lists. Report an additional description-only screen of exact UniProt links with the same unrelated label and length rules, before any scoring. Separate the anonymous inputs and verify all digests. Preserve [the existing key](../candidate-enzymes/evidence/lock.json). No new proteins in either denominator.

Use HMMER independent domain E values, with PF13843, PF18758 and PF07592 as three separate single-core cutter families. Ku requires PF03731, PF02735 and PF03730 in that order, PF02735 as core. The additional completeness points require each domain at 80% profile coverage and E at most 1e-5, ordered without overlap, no partial model or internal stop. The conservation points require the same order at 60% and E at most 1e-5 in both partners, with two distinct relatives. Run DIAMOND 2.1.9 sensitive in each direction across each complete pair of proteomes, E at most 10, unique highest bit score before filtering for at least 60% coverage of each sequence in both directions. Ties give no reciprocity credit. Use genome-local BLASTN hits to each frozen Dfam element with E at most 1e-10, at least 70% identity and 80 bases. Union the covered coding bases separately per element on the same contig. Penalize only above half for one element. Do not equate an absence of hits in this panel to a proven host gene.

Run the same TBLASTN control on both translated outgroup genomes with the 21 frozen structure reference sequences, E at most 1e-5 and at least 60% query coverage in one alignment. Report contigs, not genes or absences. Search the Brachionus author proteins, full IFP2 and its fragment with the same family profiles. No outgroup or reference accession participates in the control ranks. Do not inspect scores until the shape comparison is complete.

At the planned group boundary only, transfer the original build archive (including its package lock), checked accessions and checked v6-048 archive to a clean two-processor instance. Use serial.sh 49. The script verifies the exact original bundle and accession file before importing. A service block or incomplete group is never eligible for this continuation.

After the two metered commands finish, use receipts to join the server run IDs with stage wall times, package and archive fingerprints, and disk size at exit. Show the largest measured child process separately from the whole server. Charge the wall time of each stage at the full price for a standalone estimate. Parallel equivalents overlap, so use the RunPod billing ledger alone for the amount spent.

## Copy interruption on 29 December

The first verified handoff moved from 048 to 005 because only groups 000 through 005 ran before the off-host receiver disconnected. The same fresh-server procedure applies with serial.sh 6 and the original checked v6-005 archive, without another handoff at 048 if this instance can finish the job. Verify the last archive and its index against the fixed hashes. Retain the same Plugin bytes and stop conditions. Never skip an unconfirmed copy, incomplete group or service limit. Run the wrapper independently of its terminal connection. Reattach the receiver to recover any pending acknowledgement.

For the third rental receipts, restore the verified run metadata and individual result JSON files under a separate root, with the original archive digests. Keep missing measurements empty. The later Liatir audit itself does not belong to that invoice.

## Local shape search

Use [forms.py](../candidate-enzymes/forms.py) after all 61 receipts have passed. Take the alphabetically first matching accession per released gene. Keep genes with identical proteins separate. Record missing links, failed or mismatched files and low confidence separately. The whole-model mean cutoff of 70 is for selecting the two 100-protein time trials only. Take the first 100 qualifying controls and the first 50 of each mixed class by versioned RefSeq accession. Publish their lists before any B2 measurement and run neither trial after an A2 stop.

Retrieve only the 21 published reference identifiers in the same version and at the same pace, without replacements. An unavailable whole family stops scoring. Store only anonymous identifiers and atom records in the search directories. Extract the verified 11-b853a93 release in the scratch root. Before the real comparison, test the [coordinate interface](../candidate-enzymes/shapes.py) on the first file of group 005 against itself. This checks mapping and lengths. It is not a family test.

Use Foldseek createdb with a lookup for each set, then search with exhaustive search enabled and report E values through 0.001 for inspection of rejected comparisons. Verify the complete indexed membership and chain lengths. Apply the original 0.0001 cutoff, both coverage thresholds and mean confidence of at least 70 in each aligned model interval, including both endpoints. Accumulate hundredths before division. Preserve the raw alignments. No family score or label is read until all available structures have been searched.

## Anonymous scoring and check

Run [grading](../candidate-enzymes/grade.py) only when the shape and domain inputs are complete. Verify the input digests before each comparison. The four families retain their original weights. Require ordered domains in the query and both reciprocal partners for conservation. Count an overlapping repeat once per gene. The repair list uses only the Ku family. Keep genes with zero or negative scores in both lists. A rank counts every gene with at least that score in the same list and organism.

Independently [reconstruct the scores](../candidate-enzymes/verify-grades.py) from domain report fields, alignment positions and the two sets of atom records, the independently checked reciprocal mappings and the genomic repeat intervals. Recompute domain order by earliest finishing interval and ranks by positions in the sorted list. Require equality of every component, all final scores and both ranks per gene. Check external hits separately. The [release step](../candidate-enzymes/reveal.py) must verify these receipts before joining names. Report all four held-out controls and their tie groups, all positive scores, the ordinary and incomplete controls and every additional top-five entry. The five slash-separated terms are the domain, completeness, shape, conservation and repeat contributions in that order. Being a competing high rank is not proof of biological function. Do not start a timing panel unless the complete benchmark succeeds.

## What the animal and RNA trials can tell us

**Other animals.** Stop before C1. The [refreshed screen](evidence/screening/index.json) contains 338 nominal species. Its [physical register](../other-animals/evidence/register.tsv) has 438 labels. Twenty-four species had two labels above nominal depth, eight retained basic metadata and none supplied a verified, adequately powered trial pair. The previous 411-row list and its exact query are unavailable. The five entries outside the seven main groups in the new screen cannot identify the original ten. The original water-flea lines also remain unidentified.

| Planned order | Evidence that prevents an independent pair |
| --- | --- |
| ERR12033965 | The [sample](https://www.ebi.ac.uk/ena/browser/view/SAMEA110398459) is labelled mixed. One physical animal was not verified. |
| SRR32862142 and SRR31644288 | Same AUS-LP1 label and different sample IDs for the resting stage. Independent specimens not established. |
| SRR30785884 and SRR30172105 | Both are male. There is no evidence for two distinguishable copies. |
| SRR27957044, depth only | Explicit pool, only 5.77 nominal molecules per copy. |

In the [labelled mixtures](../other-animals/evidence/pairs.json), all 32 sites per organism recovered both forms. The [actual ciliate fragments](../other-animals/evidence/raw.json) did not reproduce that sensitivity. The [capped breaks](../other-animals/evidence/caps.json) yielded zero false internal joins on 12 sides. The [old detector](../other-animals/evidence/known.json) recovered 50 of 58 under the original criterion, but the [exact join](../other-animals/evidence/exact.json) retained just 15. With 80 planted positives per trial we recovered 0, 2 and 6 at depths 20, 30 and 40 at low error, and zero at high error. No false calls. [The fallback](evidence/receipts.json) took 71 minutes for 30.83 billion letters at a standalone equivalent of $1.83. No informative negative, new species claim or defensible price per eligible pair. Recommend zero further spending on this arm.

**Genes and short RNA.** The [155 records](../segment-rna/evidence/roles.tsv) give no verified contrast matched to the DNA. The [reconstruction](../segment-rna/evidence/rebuilt.json) matched all 543 candidate and 600 ordinary places. No complete [annotated gene](../segment-rna/evidence/annotation.json) qualified inside a candidate. Only four candidate pieces occur in this reference. This leaves genes on the other 539 pieces largely unknown. The nine eligible ordinary genes do not answer that question. Stop the gene arm.

The two masked timings retained 22,822,211 uniquely mapped pairs out of 27,296,479 for [SRR7962068](../segment-rna/evidence/blind-old.json) and 15,053,903 of 16,641,634 for [SRR27129953](../segment-rna/evidence/blind-new.json). Exclude both and their duplicate releases. For the separate short-RNA question, 539 candidate sites and 587 ordinary sites were technically eligible. This count is independent of the number of segments absent from the reference. In [one](../segment-rna/evidence/short-one.json) and [two](../segment-rna/evidence/short-two.json), four planted fragments sufficed in at least 95 of 100 replicates in each class at that and every higher level. No false calls in those controls. These were idealized simulations of 8,632,279 and 13,152,441 reads of 50 letters. They cannot establish sensitivity in real samples.

**Only C3 short ends merit consideration.** Two wild-type preparations are reported as biological replicates but share a sample ID. Verify strain and DNA correspondence first. If unresolved, restrict any proposal to descriptive evidence. No RNA molecule from either reserved collection was opened. A later analysis would need a separate decision and published rules. Allow 1–2 hours on 16 processors for the two files, reference restoration, background checks, agreement and independent recount. At the quoted $0.769/hour, cap the whole task including teardown at $2. This is a planning allowance. No spending on C was authorized.

## Transport interruption

Keep the failed 045 archive under its original name. Do not treat missing acknowledgements as completed copies. Restore only the exact archived prefix inside Liatir. A replay must validate the archive hash, failure type, original Liatir run ID, accession range, order and all saved files with both parsers. Test the exception handler in resume-check by forcing a local timeout on the first missing accession. No external request is made in this regression test. Require a saved interruption and no completion mark.

After the copy and regression checks only, use serial.sh 45 on the same instance in a fresh directory. Extend the connection timeout to 120 seconds and the acknowledgement allowance to one hour. Reuse earlier responses and make one attempt per remaining accession in order, at the same minimum interval of 1.05 seconds. Stop on any new service block. Retain the successful retry separately as fixed-045 and require complete agreement and verified external copies as before. No weight, family, model version, stopping threshold or choice of controls changes.

## Restoring a checked prefix

The same-instance offline recovery above passed before deletion. Repeated failures of the RunPod connection, including management and file-copy traffic, prevented reliable further copying. Use a fresh RunPod location for the remaining network leg. This supersedes the earlier same-instance instruction only after the offline check. Restore groups 044 and interrupted 045 with the resume-check archive and original accession list. Verify all hashes on both machines. Restore the original copy receipts, retaining their true off-host status. Use the exact 83ba85b2 bundle in the resume-check archive and the same Liatir 1.2.0 runtime. Run serial.sh 45 to revalidate and reuse the partial files, never to skip to 046. The ledger records the new completed group separately from the retained failed archive. No service refusal authorized this move, and a refusal stops the series.

## Timing after the cutter pass

Use [the two prepublished panels](../candidate-enzymes/evidence/time-controls.json) unchanged. [Time](../candidate-enzymes/timing.py) the 100 confident controls first, then the 50 missing plus 50 low confidence controls, with separate Liatir workspaces. In each, search the same profiles on all 100 sequences, request each distinct linked v6 model once at least 1.05 s apart and search all exact copies against the same 21 references. A missing link generates no request. Count a missing file (404 or 410) or changed digest as unusable. Stop on other request errors. No retries on a refusal. Record search, download and elapsed time, memory, working directory bytes and the final Liatir footprint separately. Whole-model confidence is only a timing stratum. Do not rank the panels or use their search scores to set parameters.

[Reconstruct](../candidate-enzymes/verify-timing.py) membership and coverage from the original identifiers, files, confidence fields and search databases, verifying request totals and saved logs. With one request per catalogue link, project the transfer duration and data size for six catalogues from each panel independently. This is a scale estimate before collapsing identical entries. Do not extrapolate control confidence to bdelloids. Keep the unlinked count and the uncertainty about A. vaga separate.

## What the enzyme controls found

The [independent calculation](../candidate-enzymes/evidence/verify-grades.json) agreed on 133,276 scores and their ranks before names were restored. The [four answers](../candidate-enzymes/evidence/reveal.json) include the last rank of each tie. In 39,642 Paramecium genes PiggyMac ranked first. In 26,996 Tetrahymena genes Tpb1 ranked first and Tpb2 second. The separate repair control Ku80c tied with three others at rank five. The released Tpb1 sequence is 1,199 of the reported 1,363 residues. [All secondary controls](../candidate-enzymes/evidence/checks.tsv) and [all positive entries](../candidate-enzymes/evidence/positive.tsv) include their component scores and reciprocal matches.

All three cutters used the same sequence family. None gained a point from structure. Only XP_012653408.1 also entered the cutter top five, at rank three on shape alone. The shared family also detects an ordinary [mobile element](../candidate-enzymes/evidence/outgroup-checks.json). This leaves the sensitivity to other families and the proportion of true cutters among new high ranks unknown. No causal inference or bdelloid ranking follows.

| Fixed controls | Searchable sequences | Searchable shapes | High mean confidence | Failed requests | Download | Sequence / shape search | Liatir elapsed | Final bytes |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| [Existing](../candidate-enzymes/evidence/time-existing.json) | 100 | 100 | 100 | 0 / 100 | 105.010 s | 0.019 / 0.408 s | 107.70 s | 46,638,262 |
| [Mixed](../candidate-enzymes/evidence/time-mixed.json) | 100 | 50 | 0 | 0 / 50 | 52.505 s | 0.023 / 0.392 s | 55.03 s | 29,806,518 |

Fifty mixed controls had no link. Missing files keep a zero structural contribution without excluding a gene. [Six catalogues](../candidate-enzymes/evidence/group-audit.json) have 13,153 missing links in 326,217 entries (4.032%). This is a first estimate of the prediction gap. Aliases may reduce it, poor local confidence and absent or changed files may increase it. Separately, [A. vaga](../candidate-enzymes/evidence/catalogue.json) has 32,378 translations for 31,582 genes in GCA_021613535.1. The older assembly has no gene models. Its missing-model count is unknown.

At the tested pace the two panels independently project 91.319 hours for 313,064 individual requests and 92–100 GB of uncompressed downloads. This assumes one request per linked record before deduplication. No deciding model was opened. See [the decision and separate budgets](../../../../../.context/state/roadmap/claude-conjectures.md#options-after-the-three-trials) before any new work.

## Final A and B bill

RunPod billed **$14.311930** including the setup, failures, idle intervals, retests, transfer and teardown of all seven study rentals. This is the sum of charges by identifier, independent of other account activity. The 137,833.006 billed seconds include overlapping servers. Compute accounts for $13.700935, temporary disks $0.610995 and GPUs $0. Per-trial cost equivalents describe shared use and are already included. Prices below exclude disk in the hourly column and include it in the billed total. Amounts are rounded independently.

| Rental | RunPod identifier | Processors | Compute per hour | Temporary GB | Billed seconds | Billed USD |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | `mnwm5tj8uixhf3` | 8 | $0.368 | 120 | 1855.341 | $0.197990 |
| 2 | `aqw2oe0xd8j9yb` | 32 | $1.472 | 480 | 12632.786 | $5.393184 |
| 3 | `p3kgke1rdygpoh` | 32 | $1.472 | 480 | 12609.548 | $5.389237 |
| 4 | `4v0brir2psdz7k` | 2 | $0.092 | 30 | 46622.437 | $1.245282 |
| 5 | `2gd2xrq8bb1kao` | 2 | $0.092 | 30 | 46303.751 | $1.236790 |
| 6 | `yohgysxho0znuy` | 2 | $0.092 | 30 | 16718.038 | $0.446683 |
| 7 | `cvkfj33bygwaog` | 32 | $1.280 | 320 | 1091.105 | $0.402763 |

[Rentals 1 and 2](evidence/rentals-1-2.json) · [3](evidence/rental-3.json) · [4](evidence/rental-4.json) · [5](evidence/rental-5.json) · [6 and 7](evidence/rentals-6-7.json). The last two hourly statements were read at 06:25 UTC on 30 December after both deletions. The last billed durations agree with the recorded rental intervals to within one second. Each hourly component and total was reconciled against the corresponding per-server statement.

Rental 2 stopped before some outputs could be collected. The lost outputs cannot serve as evidence. The needed checks were rerun, with off-server verification for the accepted outputs. The later transfer interruptions and their recoveries are preserved in the [progress ledger](../../../../../.context/state/roadmap/claude-60-animals-enzymes-and-rna.md#progress). Every study Pod was deleted and its absence verified. There were no persistent mounts to retain. The [last eleven archives and key cleanup](../../../../../.context/state/roadmap/claude-conjectures.md#comparison-server-removed) were checked. A final list including cluster members showed only the seven untouched, stopped CellGemma Pods.

The three control and timing questions are closed. C has not started. The [proposed budgets](../../../../../.context/state/roadmap/claude-conjectures.md#options-after-the-three-trials) require a new decision.
