# Chromosome 6 · paired-line sensitivity check

23 December 2026 UTC, before evaluating any marker counts. Keep the four-library [primary test](../README.md) unchanged. This check uses the two D5C3 samples and H3C4 at generation 68. Reserve H3C4 at 133 for a subsequent comparison. Reuse the full Liatir alignments read-only. Same data and mapping, different measurement.

Count only first mates of proper pairs, excluding unmapped, secondary, supplementary, duplicate and failed reads. Use mapping and base quality at least 30, end-to-end matches without gaps or clipping and trim ten bases from each end. At sites with 0.5–2 times each sample's median window depth in all three libraries, measure the probability that two distinct reads disagree. Average equally over sites, without selecting variants. Report the first and last 3.15 million bases and the middle separately, plus nonoverlapping 100 kb windows. Use zero-based, half-open coordinates.

At a second set of sites, require two common bases in H3C4-68, each with at least 30% support and at least two observations per strand, together at least 98%. Count sites where both D5C3 samples show the same one of those bases at 95% or more, the opposite bases, or neither pattern. Report the unresolved category in the denominator. The result tests local agreement through time. It cannot identify excised segments or replace the four-library decision.

## First measurement

23 December 2026 · [Figure](../../../validation/60/paired-check/three-chromosome.svg) · [Regions](../../../validation/60/paired-check/three-regions.json) · [139 windows](../../../validation/60/paired-check/three-windows.tsv) · [Liatir run IDs and hashes](../../../validation/60/paired-check/runs.json)

| Region | Eligible bases | Read disagreement D5C3-45 | D5C3-81 | H3C4-68 | Same predominant base in D5C3 at both times |
| --- | ---: | ---: | ---: | ---: | ---: |
| First 3.15 Mb | 2,291,812 | 0.0712% | 0.0715% | 0.7511% | 25,713 / 27,451 |
| Middle | 6,543,515 | 0.6825% | 0.6836% | 0.6959% | 1,143 / 75,426 |
| Last 3.15 Mb | 2,286,867 | 0.7239% | 0.7231% | 0.7252% | 7 / 25,568 |

The reduction is localized and the predominant base agrees between generations 45 and 81 wherever both samples met the 95% threshold in the first region. No marker in that region showed opposite predominant bases. The other 1,738 markers were unresolved. These linked positions do not constitute independent animals.

**Exception at the tip.** The first 100 kb had 0/145 concordant predominant calls, with only 14,491 eligible bases. Read disagreement was 0.759%, 0.779% and 0.839% respectively. Next came 267/326 concordant calls. The 3.0–3.1 Mb window had 442/879, followed by 0/961. These observations describe the data. They do not set a new boundary. Repeats, low coverage, assembly differences or genuine variation near the tip remain possible. Shared mapping can bias both methods. This check does not establish copy number, segment excision or inheritance.

## Four-library measurement

23 December 2026 · [Figure](../../../validation/60/paired-check/four-chromosome.svg) · [Regions](../../../validation/60/paired-check/four-regions.json) · [139 windows](../../../validation/60/paired-check/four-windows.tsv) · [Mapping runs](../../../validation/60/paired-check/source-runs.json) · [Run IDs and hashes](../../../validation/60/paired-check/runs.json)

Both H3C4 samples must support the same pair of common DNA letters. Both D5C3 samples must have at least 95% support for the same one of those letters to count as concordant. The last column uses the exported confirmSame and restricted counts. All unresolved sites remain in the denominator. The four disagreement rates instead use every eligible base.

| Region | Eligible bases | D5C3-45 | D5C3-81 | H3C4-68 | H3C4-133 | Concordant / tested |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First 3.15 Mb | 2,165,876 | 0.0719% | 0.0723% | 0.7820% | 0.7803% | 23,756 / 25,154 |
| Middle | 6,442,868 | 0.6890% | 0.6899% | 0.7023% | 0.6997% | 1,075 / 70,142 |
| Last 3.15 Mb | 2,213,541 | 0.7396% | 0.7390% | 0.7405% | 0.7394% | 6 / 23,313 |

**The regional contrast persists with the second comparison sample.** Concordance reaches 94.44% on the left. The other 1,398 sites there remain unresolved. No site showed opposite predominant letters. At the tip only 12,333 of 100,000 bases passed the four depth filters. All 67 comparison markers there remained unresolved. The next window had 239/281 concordant markers. At 3.0–3.1 Mb the count was 416/821, followed by 0/887. The two comparison samples belong to one line, and both analyses reuse the same alignments. These are sensitivity checks of the local contrast. They cannot establish a uniform interval from coordinate zero or show that DNA was cut out.

## Reproduction

Use the [primary setup](../README.md#replay) and the [secondary Plugin](src/index.js). Stage this directory beside the original plugin directory so that its tools.js helper is available at build time. Build unsigned with the same API and CLI, then import into a separate profile. No core changes. Run stage fixture first. It checks read filters and known counts. Supplying the D5C3 files in reverse order must fail. For stage three use the actual sorted and indexed BAM paths below. The integrated Samtools step uses the matching header and the first mate of each high-quality proper pair. It removes its own temporary SAM files on success.

~~~sh
liatir run "60 Paired check" --workspace "60 Secondary check" --json \
  --input stage=three --input "t45=$bam/D5C3-45.bam" \
  --input "t81=$bam/D5C3-81.bam" --input "c68=$bam/H3C4-68.bam"
~~~

For the four-library comparison replace `stage=three` with `stage=four` and add `--input "c133=$bam/H3C4-133.bam"`. This adds H3C4-133 to the depth filter and then restricts the comparison to bases supported at both H3C4 times. Redraw the figures from the window tables with `node plot.mjs three` and `node plot.mjs four` in this directory.

## What the published boundary means

Houtain et al. compared each sample with the ancestor in 55,572-base windows on chromosome 6. The [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC13564844/#F2) warns that repeated DNA can give misleading read placements near chromosome ends. [Figure 2A](https://pmc-oa-opendata.s3.amazonaws.com/PMC13564844.1/sciadv.aee0891-f2.webp) shows a lower score near coordinate zero than across much of the adjacent region. [Figure S5, page 10](https://pmc-oa-opendata.s3.amazonaws.com/PMC13564844.1/sciadv.aee0891_sm.pdf#page=10) shows variable coverage there. This is a visual comparison. The article does not establish uniform loss from the first base. Our 100 kb rule is stricter and measures something different. The exception alone cannot contradict the published regional result or establish a mapping artifact.

Checked 23 December 2026 against the article XML in the [original ledger](../../../validation/60/sources.csv). SHA-256 for the linked Figure 2 and supplement respectively was 5672be8b4c87b411ddea8c58aacc8afa4e6f370abdc59bc37aabde00d204fec5 and ae7aceeb5dac387c596a2a0e13c43e0266b4f26aaaf96c3efd762b2c620cf33b.
