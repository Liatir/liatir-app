# Small RNA at the ends of DNA pieces

Do small RNA molecules occur more often at the edges or inside the pieces than on nearby DNA, ordinary differences and mobile DNA? This is a descriptive study. Two libraries share one sample code. Even an excess in both could reflect the silencing of DNA that copies itself, and would not establish cutting or its direction.

[Read the result and its limits](#result-on-30-december-2026) · [See the transfer correction made before any study data arrived](#transport-correction-before-any-study-reads)

## Scope and order

1. Use only two wild-type files from [the published study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4858778/), [SRR3185495](https://www.ebi.ac.uk/ena/browser/view/SRR3185495) then [SRR3187155](https://www.ebi.ac.uk/ena/browser/view/SRR3187155) in reporting order. They can run separately in parallel. The paper describes biological replicates, indexed 50-base reads and custom Illumina adapters. The [archive](../segment-rna/evidence/conditions.tsv) gives different experiments but one sample SAMN04514955, submitted as Adineta_vagaMBL. No verified physical independence or correspondence to the founding DNA line. Count one source and zero independent confirmations. Do not combine counts for inference. No ordinary RNA, genes, treatment contrasts, enzyme or species tests.
2. Before downloading reads, publish this protocol, the Plugin code and the versioned input table. In Liatir on RunPod restore the checked [annotation and controls](../follow-up/evidence/runs-3.tsv). Run `c3-lock` on DNA and artificial checks only. Publish the exact DNA inventory including sequences by digest, gene boundaries, matched pairs, discarded loci and reasons, readable positions, mobile references, Liatir receipt and the built Plugin digest. Check public main and time before opening the two archives. No change of rule after release. Give each run its own Liatir workspace.
3. Only on agreement run `c3-first` and `c3-second` once with that identical Plugin. Fetch by HTTPS from the ENA links, require exact byte counts, MD5, read counts and lengths, record SHA-256. A transport retry before verified input is allowed. Stop on a failed check or disagreement. Run `c3-agreement` only after both pass. Keep the records, verify their copies outside the server, remove the server and temporary keys and reconcile its bill. Total limit $2.

## DNA before RNA

Use the [previously reconstructed](../segment-rna/evidence/rebuilt.json) 543 candidate pieces and 600 ordinary differences against GCA_021613535.1. All loci contribute to the uniqueness check, even if excluded later. The reference contains the six chromosomes, microbial and food sequences, 88 mobile records and the fixed artificial controls. Add the other form of each locus with exactly 24 outside bases on each side so no full 25-letter word in a flank is duplicated. Freeze the matched portion of the **real** ordinary differences as controls. The earlier timing trials generated artificial reads only. None of their fragments or simulated sites enter as observations. Include the two mobile-family references Athena and Avmar1 in a separate check of repeated matches.

Use unique outside anchors, at least 100 interior bases and 100 unambiguous bases on each side, as in the artificial trials. Exclude overlapping 100-base neighborhoods across loci to avoid double counting. Keep a region only when some start is readable for every tested length in all four classes. A readable start contains a 25-letter word found exactly once anywhere in either orientation, counted with both DNA forms and decoys present. Count a palindrome as ambiguous. Independently recount uniqueness with a second implementation. Report missing and repetitive regions and retain zeros.

Compare candidates in identifier order to available ordinary controls without replacement. Require a longer to shorter length ratio at most 1.25, at most five percentage points difference in G+C fraction inside the piece and at most five in the fraction of unique interior 25-letter words. Minimize the sum of absolute differences in the two fractions and relative length difference (divided by the longer length), then choose the lowest identifier. Publish unmatched loci separately. With fewer than 20 pairs the comparison stays descriptive with no enrichment calls.

## Fixed read handling

Determine the start of the custom adapter without looking at DNA matches. In the first 200,000 reads, count exact 12-letter words starting after 16 to 37 bases. Require at least 2% of those reads in occurrences, no preceding base over 80% and one following base at least 80% of occurrences. Take the most frequent qualifying word, then alphabetical order. Require the same word for both files for a concordance claim. Report the adapter and length histogram. Use only single occurrences at offsets 16 through 38 and remove the adapter and everything after it. Require 25–32 letters, A/C/G/T only and every retained base at least Phred 20. Require at least 100,000 retained fragments in each library. Reject unsupported adapter or failed quality control. The threshold is a technical minimum. Perfect simulations recovered four planted fragments in at least 95 of 100 trials in each class. They give no real-sample detection limit.

Count exact, entire inserts on either strand. Assign left and right when the fragment crosses that boundary with 6–24 letters on each side. Interior falls wholly within the piece. Adjacent falls wholly within either 100-base outside flank. Report the pooled 88 mobile records with the same exact and unique rule, outside the piece classes. All accessible windows use both orientations. A fragment must have a unique 25-letter word. Record unresolved matches without one separately, counting each read once per reported group even for multiple placements. Count full repeated matches separately from unique hits. Exclude matching in both orientations at one position from unique evidence. Never add repeated matches to support. Also report all exact matches to each of the two known mobile families, independent of unique placement. No organism of origin is inferred from a shared sequence.

One read gives at most one unique vote. No molecular barcodes are assumed. Report read counts, distinct sequences and strands. For descriptive site support require four uniquely placed reads and at least two distinct insert sequences in that file, same place and class. Report agreement at exactly the same site and class in both files, separately for candidates and ordinary sites. Report all retained loci as well as the matched subset, including zero-count places.

## Comparison and checks

For each class sum the available starts for each length times the number of retained fragments of that length in that file. Divide the read count by this exposure and multiply by a billion, giving reads per million retained fragments per thousand readable starts. Both orientations at a start share that denominator. Use the same length weighting for mobile elements. A zero denominator is unavailable.

Twelve exploratory one-sided paired sign tests compare the left, right and interior rates to (a) the same class in the matched ordinary difference and (b) the adjacent region at the candidate, in each file separately. Use integer cross-products for signs, include pairs with one zero and report ties including double zeros. Use the exact upper binomial tail with equal chances after removing ties, or one for no signs. Multiply each probability by twelve and cap at one. Use the 5% family-wise cutoff only with at least 20 matched pairs. No other significance tests or site selection. Report the mobile rates as another explanation, without a significance test.

An exploratory lead requires the same class to exceed both comparisons after correction in each file, aggregate rates above both comparators in both files and at least one site supported in that class in both files. Show the mobile benchmark even then. The formal verdict is **unresolved** because replication and strain are uncertain. A weak signal cannot exclude activity in the animals. Recount trimmed sequences from raw files and counts in a different way, check readable starts and independently verify comparisons and agreement. Do not interpret unverified counts.

## Reproduce the checks

Use a clean Ubuntu 24.04 RunPod scratch directory at /data. The [setup](setup.sh) requires the checked control archives from A, named annotation.tar.gz and assay.tar.gz, plus bundles.tar.gz for the package lock. The [earlier run register](../follow-up/evidence/runs-3.tsv), [source instructions](../follow-up/README.md) and [input manifest](inputs.tsv) identify their provenance. The published package script checks the original archive bytes. Regenerated archives can have different timestamps, so compare the extracted input digests before asserting equivalence. The study inputs are public. Keep personal credentials out of exports.

From the exported source root run `bash showcases/claude-conjectures/pilot/60/small-rna/setup.sh`. It builds the Plugin using the archived dependencies. From the pilot directory invoke `bash follow-up/trial.sh "$PWD/small-rna/.liatir/liatir-60-small-rna.lia" "60 Small RNA" /data STAGE` once for each authorized stage. Between c3-lock and the publication check run c3-dry on 200,000 artificial background reads plus planted controls. It exercises the real adapter detection, two trim paths, reverse strands, boundary offsets, repeated sequences, distinct-read requirement, mobile family check and rejection of poor quality. A failed stage blocks its successors. The published DNA digest includes the exact sequence of each reconstructed piece. Keep the two original libraries and all read-level files off the repository.

## Frozen before the two libraries

At 13:07:51 UTC on 30 December Liatir run `13739ebe-2816-434d-9a6e-6195cdbca2b8` began with the restored input manifest. The [receipt](evidence/lock.json) and independent enumeration cover all 1,143 [DNA locations and piece digests](evidence/sites.tsv.gz), the [gene boundaries](evidence/genes.bed.gz), [mobile references](evidence/mobile.tsv), [start counts](evidence/starts.tsv) and [327 matched pairs](evidence/pairs.tsv). Counts in the two compressed tables are bound to their uncompressed file digests. Two ambiguous anchors and two short regions excluded four candidates. Of 600 ordinary sites, eight failed the anchor rule, five were short and two more lacked readable starts. The full summaries cover 539 candidates and 585 ordinary sites. The paired comparisons exclude 212 and 258 unpaired sites respectively. The two methods agreed on all 745,255 unique words.

[Dry run](evidence/dry.json) `ff329b1d-ab7e-4ff3-9606-23f4ccbaeb84` recovered four planted fragments in each of four regions, two in either orientation, rejected poor quality and repeat evidence and detected both mobile controls. Both stages verified the exact same Plugin, SHA-256 `508eb19694f76b4e13deb3a2eb333e63fef4c1c0427b6c4349b00a6ac80e567a`, from b4566b7d. Keep this bundle unchanged for both libraries and the comparison. The first attempt stopped on a Windows line-ending mismatch in the local input table. [Restoring the original bytes](../../../../../.context/state/roadmap/claude-conjectures.md#input-line-endings) changed no scientific input or rule. No study library was opened before this publication.

## Transport correction before any study reads

The first two connections failed before creating a read file. Both original Liatir error records are retained. The transport retry uses the same [range transfer](../follow-up/ranges.py) as the masked RNA trials, via the ENA Globus mirror, with the original file paths, sizes, checksums and a fresh directory. It records the actual source for each range. This replaces only the failed download call in the package. The new bundle must reproduce the published DNA and dry run receipts byte for byte. Publish and verify the replacement fingerprint before either input is transferred. Use the same new bundle throughout. Only the transport and package fingerprint are superseded. No study sequence had been obtained, no count examined and no comparison altered.

The replacement Plugin from 5b67e595 has SHA-256 `a159f2d52520b10a347ad17975cb6ad7aa4e3bc5671c8fed854efac6b7f94241`, recorded on public main at 5099c3dbc592092e80f24b60715585efe18671a7, verified 30 December 2026 at 13:13:00 UTC. DNA run 3682dc52-6e2c-4822-8a00-189dbc9deaf9 and artificial run 9857c4d2-8e76-4b69-a413-b07461658812 gave byte-identical [DNA](evidence/lock.json) and [artificial](evidence/dry.json) results, including the independent checks. No real file was obtained before this validation.

## Result on 30 December 2026

**The two files do not give a clear clue that small RNA marks where to cut.** We saw the same left edge in both files for one of the 327 pieces we could compare, and the same right edge for two. Among the 327 ordinary differences the counts were one and five. Both files showed small RNA inside 15 of the pieces and 19 of the ordinary differences. Some pieces attract many reads, but this pattern does not hold across the group. Mobile DNA also attracts many small RNAs.

The answer remains **unresolved**. Missing a general pattern cannot rule out a role for RNA at particular places, in other cells or at a different time. The two files share one sample identifier. We cannot confirm that these animals carried the same DNA pieces as the animals used to make the list. The earlier sensitivity check used perfect simulated fragments. No result here demonstrates cutting, silencing or gene activity.

### Evidence for each file

The archive accepted the [first transfer](evidence/first-transfer.json) and [second transfer](evidence/second-transfer.json) through the alternate route after the final verification on public main at 0535d4479bba8308b47e6cf8e6eb8a0351cf6d59, 13:15:32 UTC. The two successful runs began at 13:15:37 and 13:15:39 respectively. Each verified both the archive checksum and the exact size. Both paths identified the same adapter prefix AGATCGGAAGAG. The read-length distributions, exclusions, distinct sequences and counts by strand are available in the linked records.

| Recorded measure | [SRR3185495](evidence/first.json) | [SRR3187155](evidence/second.json) |
| --- | ---: | ---: |
| Input reads | 8,632,279 | 13,152,441 |
| Reads retained after trimming and filters | 5,255,915 | 8,751,476 |
| Unique placements across all listed regions including mobile controls | 107,648 | 168,991 |
| Distinct placed sequences | 50,503 | 59,150 |
| Multiple placements touching candidates | 165 | 194 |
| Multiple placements touching ordinary controls | 6,012 | 9,653 |
| Multiple placements touching mobile records | 172,350 | 278,193 |
| Other ambiguous matches, ordinary / mobile | 10 / 4 | 11 / 5 |
| Athena / Avmar1 exact matches including repeats | 194 / 31 | 278 / 53 |

The repeated and family rows may overlap and are excluded from unique evidence whenever placement is ambiguous. See the [first](evidence/first-counts.tsv) and [second](evidence/second-counts.tsv) site tables for all of the 539 eligible pieces, 585 ordinary sites and 88 mobile records. Read counts can include amplified copies. Distinct sequences do not establish independent molecules.

### Comparison at the same locations

Numbers in this table count places with four or more uniquely assigned reads from at least two distinct insert sequences. Both means the same place and the same region met the rule in each file separately. A site may contribute to more than one region. No rows should be added.

| Region | Matched candidates, first / second / both | Matched ordinary, first / second / both | All candidates, both | All ordinary, both |
| --- | --- | --- | ---: | ---: |
| Left edge | 1 / 2 / 1 | 1 / 2 / 1 | 1 | 9 |
| Right edge | 2 / 2 / 2 | 5 / 5 / 5 | 2 | 11 |
| Interior | 16 / 19 / 15 | 21 / 28 / 19 | 24 | 46 |
| Adjacent DNA | 8 / 11 / 7 | 20 / 26 / 18 | 7 | 40 |

These are library-specific rates per million retained reads per thousand readable starts, weighted by the observed length distribution. Mobile references provide a descriptive comparison only.

| DNA | First | Second |
| --- | ---: | ---: |
| Matched candidate left edge | 1.87 | 1.52 |
| Matched ordinary left edge | 0.77 | 0.83 |
| Matched candidate right edge | 2.94 | 2.66 |
| Matched ordinary right edge | 5.66 | 7.14 |
| Matched candidate interior | 21.36 | 20.13 |
| Matched ordinary interior | 12.87 | 9.13 |
| DNA beside matched candidates | 1.28 | 0.91 |
| DNA beside matched ordinary differences | 9.63 | 7.90 |
| Mobile DNA | 104.94 | 111.66 |

The higher pooled rate in the matched interiors deserves care. In the first file only 28 paired interiors had a higher rate than their ordinary match and 45 had a lower one. In the second the counts were 29 and 54. The other pairs were tied. A high pooled count can come from a few busy places. Among all eligible sites the ordinary interior rate was higher than the candidate rate in each file. No extra tests were selected from these patterns.

[All twelve comparisons and their checks](evidence/agreement.json) failed to reach the predeclared threshold. For the interior versus neighboring DNA the corrected probabilities were 0.0564 and 0.7135. None of the other ten reached the cutoff either. Both independent placement paths and the separate checks of the test counts agreed. Do not select particular sites from these results for another test on the same files.

### Verification trail

| Liatir run | Elapsed including startup | Exit directory bytes |
| --- | ---: | ---: |
| SRR3185495, 9e928c0f-6bf1-40f7-a89d-15c64944018d | 104.48 s | 630,597,476 |
| SRR3187155, d28f8fd6-b3f8-450d-9c69-215285f5b530 | 126.50 s | 1,008,885,710 |
| Agreement, d7bbab86-e52a-4813-bb24-a75fa573090b | 31.02 s | 65,793 |

The two files ran concurrently. These elapsed times cannot be summed as a bill. The exact publication order, failures and cleanup are in the [progress ledger](../../../../../.context/state/roadmap/claude-60-animals-enzymes-and-rna.md#progress).

### Cost and removal

The [RunPod statement](evidence/bill.json) for `w9lq76mqom85bg` shows 916.079 seconds at $0.736 per hour for 16 processors. Compute cost $0.187287 and the 240 GB temporary disk cost $0.008333, for **$0.195621** in all. This includes the interrupted connections and all checks. We verified eleven off-host copies, deleted the server and confirmed its absence. Both the temporary key pair and isolated host record are gone. The earlier trials and this separate follow-up together cost $14.51. No additional study was started.
