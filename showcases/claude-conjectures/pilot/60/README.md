# 60 · step 1 in Liatir

22 December 2026 UTC · [Plan](../../report/60.md) · [Inputs](../../datasets/60/first-test.csv)

[Secondary measurement of the same alignments](paired-check/README.md#four-library-measurement) · [Four-library chromosome plot](../../validation/60/paired-check/four-chromosome.svg)

## Primary outcome

23 December 2026 · [Figure](../../validation/60/primary/retention.svg) · [Summary and commands](../../validation/60/primary/markers.json) · [139 windows](../../validation/60/primary/markers.tsv) · [Run and file hashes](../../validation/60/primary/run.json) · [Four mapping runs](../../validation/60/paired-check/source-runs.json)

**Stop before step 2.** All seven tool commands succeeded. Of 246,470 two-letter variant positions, 215,224 showed both letters in both H3C4 samples. Neither chromosome end yielded the required stretch of at least one million bases with at most 10% retention per informative window in both D5C3 samples.

| Chromosome 6 position in bases | Comparison markers | D5C3-45 retention | D5C3-81 retention |
| --- | ---: | ---: | ---: |
| 0–100,000 | 258 | 100% | 100% |
| 100,000–200,000 | 389 | 29.7% | 47.3% |
| 200,000–300,000 | 603 | 17.5% | 31.4% |
| 13,800,000–13,893,210 | 247 | 100% | 100% |

**Denominators matter.** The marker count describes H3C4. Retention uses only those markers with a clear one-letter or two-letter call in the particular D5C3 sample. The exported table omits the number of such calls, so the precision of the reported rates at low depth is uncertain. Its het columns count all qualifying two-letter sites in each sample, including sites outside the comparison set. Do not report 258/258 or 247/247. Read depth in the first window was only 34.4–63.6% of the respective chromosome medians. Repeats, low coverage and genuine differences remain possible. The [secondary method](paired-check/README.md#four-library-measurement) applies stricter filters and leaves all 67 tip markers unresolved for shared predominance. Its counts answer a different question.

**Exploratory observation.** In all 20 windows from 1.0 to 3.0 million bases, the exported retention rates are at most 4.5% in both D5C3 samples. The next window rises to 50.6% and 50.8%. Even the earlier 0.7–1.0 million region exceeds 10% in both samples. This pattern is consistent with the broader [published comparison](paired-check/README.md#what-the-published-boundary-means) but fails the terminal rule. No interval was selected. Copy number, residual mixture and orientation checks conditional on an interval were never reached. Neither excision nor its absence follows. Choosing the internal region now would require a separate validation design.

The original workspace scored the four real libraries once. All mapping records agree on reference SHA-256 `8bdde797f286f5a63bf7455b7349d7749adc0a2d5584c942ef24a679d6fe0b78` for the uncompressed FASTA. This worktree verified the four run records and read its marker outputs without rerunning the analysis. The rebuilt and original archives differ, but both manifest and executable payload hashes match. The local mapping stages took 92,000 seconds summed across samples. Scoring took 2,701 seconds. No external compute charge. Redraw the figure with `node plot-retention.mjs` in this directory.

## What runs

One Node Plugin, **60 Chromosome 6** ([source](plugin/src/index.js)), run directly with `liatir run` in released Linux Liatir 1.2.0. It starts Liatir's bundled tools itself (bwa 0.7.19, samtools 1.24 and bcftools 1.24 from the Native Tools box), so every scientific step runs inside Liatir. Large intermediate files go to a working directory given as `scratch`. The run outputs (a JSON summary and a TSV table) are stored by Liatir as the run's result.

- **`stage=map`**, once per library ([map.js](plugin/src/map.js)). Refuses any file whose name, size or MD5 differs from the published record ([inputs.js](plugin/src/inputs.js)). Prepares the reference once, then runs `bwa mem` → `samtools fixmate -m` → `sort` → `markdup` → `index`, and reports `flagstat` and per-chromosome `coverage`.
- **`stage=markers`**, once ([markers.js](plugin/src/markers.js)). Joint `bcftools mpileup` and `call` of the four libraries on CP075497.1 (chromosome 6, 13,893,210 letters), `samtools bedcov` depth in 100 kb windows, then the scoring below.

The scoring rules (`RULES` in markers.js) were fixed before any read was mapped. A **marker** is a biallelic SNP with quality ≥ 30 that is heterozygous (alternative fraction 0.2–0.8, depth 0.5–2× the library's median) in both H3C4 libraries. A window is **lost** in D5C3 when at most 10% of its markers stay heterozygous, among at least 10 markers. The terminal interval runs in from a chromosome end over lost windows in both D5C3 libraries. Step 1 **passes** when exactly one end has an interval of at least 1 Mb, D5C3 keeps a median of at least 80% of markers heterozygous elsewhere on chromosome 6, and every library's median depth inside the interval is 0.8–1.25× its chromosome median (a loss by copying over, not a deletion). A boundary within ±0.5 Mb of 3.15 Mb is **recovered**. Further out, it is **recovered with a different boundary**. The pooled minor-allele fraction at markers inside the interval estimates residual mixed DNA, the floor for false support in step 3.

[Known-answer checks](check-analysis.mjs) covered a forward and a reversed interval, no loss, a deletion and sample order before the first run. Additional artificial controls on 23 December checked a sparse tip, exactly 10% retention, a value above 10% and unclassifiable calls. All passed. The scoring implementation stayed unchanged.

## Replay

Node 22.14.0, precompiled `@liatir/api` and `@liatir/cli` 2.0.1 (entry SHA-256 `6089307c…` and `cb2b9e27…`, as in the 304 studies), and the Liatir 1.2.0 `.deb` (SHA-256 `ecedce8b…`, binary `dba329f8…`) unpacked with `dpkg-deb -x` into a private directory. WSL2 Ubuntu 26.04 with WSLg, six logical CPUs, 11 GiB memory. Build as in the [304 replay](../../benchmark/304/README.md#reproduction-on-a-local-machine) (copy `plugin/`, add the API under `node_modules/@liatir/api`, `node "$cli" build`). Then, with `HOME` pointing at an empty private profile:

```sh
liatir plugins import liatir-60-chromosome-6.lia --json
for lib in D5C3-45:SRR23282504 D5C3-81:SRR23282503 H3C4-68:SRR23282499 H3C4-133:SRR23282498; do
  liatir run "60 Chromosome 6" --workspace "60 Rotifer" --json --input stage=map \
    --input scratch=/mnt/e/liatir-60/work --input label=${lib%%:*} --input threads=6 \
    --input reference=$in/GCA_021613535.1_ASM2161353v1_genomic.fna.gz \
    --input readsR1=$in/${lib#*:}_1.fastq.gz --input readsR2=$in/${lib#*:}_2.fastq.gz
done
liatir run "60 Chromosome 6" --workspace "60 Rotifer" --json --input stage=markers \
  --input scratch=/mnt/e/liatir-60/work
```

The [paired alignment template](paired-alignment.json) prepared at selection is not used. Its built-in BWA step writes an unsorted SAM into the profile and has no sort, duplicate or pileup step.

## Controls before the real run

Run through Liatir on 22 December: the markers stage before any mapping was refused (`Reference not prepared`), and a library still downloading was refused on size (`3116265472 bytes, published 5128281135`). Both returned exit 1 and no outputs. A software rehearsal of every tool argument on 20,000 read pairs used the same bundled binaries outside Liatir. Its outputs were discarded and are not evidence.

## Result, 23 December: failed under the fixed rule

All four `map` runs and the `markers` run ended `done` with exit 0. Their Liatir outputs and run records are in [results/](results/).

| Library | Reads | Mapped | Properly paired | Duplicates | Chr 6 median depth | Hours |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| D5C3-45 | 94,641,414 | 88.87% | 87.68% | 3,222,152 | 201 | 8.6 |
| D5C3-81 | 71,055,907 | 97.80% | 96.64% | 2,455,951 | 161 | 6.4 |
| H3C4-68 | 50,828,428 | 97.32% | 96.06% | 1,756,719 | 115 | 4.6 |
| H3C4-133 | 65,841,607 | 85.75% | 84.49% | 1,963,108 | 132 | 6.0 |

Joint calling found 246,470 SNP sites on chromosome 6. 215,224 of them are markers. The verdict is **failed**: `no terminal interval lost in both D5C3 libraries`. The scan took 45 minutes. Per-window figures are in [markers.tsv](results/markers.tsv).

What the windows show:
- **1.0–3.0 Mb:** lost in both D5C3 libraries. At most 4.5% of markers stay heterozygous in any of the 20 windows. Depth is 0.88–1.09× the chromosome median, so this is a loss by copying over, not a deletion.
- **3.0–3.1 Mb:** about half the markers are retained, so the boundary lies in this window. The published boundary is 3.15 Mb.
- **From 3.1 Mb onward:** markers are retained. The exception is one lost window, 3.8–3.9 Mb (0.6% retained).
- **The tip, 0–1.0 Mb:**
  - The first window keeps all its markers. Its depth is unusual: 0.57–0.64× in D5C3 and 0.34–0.37× in H3C4.
  - 5 of the next 9 windows in each library retain 17–47% of markers, above the 10% rule.
  - The fixed rule walks in from the chromosome end, so it stops at the first window. It finds no interval.

The plan asks for a markers-only contrast: D5C3 lost, H3C4 kept, normal copy number. That contrast holds over 1.0–3.0 Mb, and its boundary is within 0.15 Mb of the published one. The fixed rule also required the loss to reach the chromosome end, and it does not. This run cannot tell whether the partial retention at the tip comes from reads misplaced among repeats near the end, or is real retained variation.

Under its fixed rule, step 1 failed. No rule was changed and no other data were analyzed. Continuing needs the owner's approval of a declared amendment.

**Why D5C3-45 and H3C4-133 map less well (checked 24 December): bacteria in the cultures.** The first 200,000 unplaced reads of each library were split by GC content (rotifer DNA is AT-rich).

| Library | Unmapped reads | Unmapped, GC below 45% | Unmapped, GC 45% or more |
| --- | ---: | ---: | ---: |
| D5C3-45 | 11.2% | 1.6% | 9.7% |
| D5C3-81 | 2.2% | 1.2% | 1.1% |
| H3C4-68 | 2.7% | 1.2% | 1.6% |
| H3C4-133 | 14.4% | 1.3% | 13.1% |

The AT-rich share is the same everywhere, so the extra unmapped reads are all GC-rich. NCBI BLAST placed 28 of 30 sampled GC-rich reads in bacteria, mostly *Agrobacterium* and other soil and water genera; the other two had no match or only a 28-letter one. These reads do not align to the rotifer genome, so they do not affect the marker scores. This side check used samtools from the Liatir box and NCBI BLAST outside a Liatir run; no result depends on it.

Aborted control: a wrong-reference control could not run, because its reads had not finished downloading. The truncated-reads control above replaced it.

## Liatir finding

Three functions in Liatir decide a file's type and disagree on `.fna.gz`. The Data library calls it `fasta.gz` (`dataFiles.svelte.ts`), the shared helper `gz` (`file-extensions.ts`), and run finalization `fna.gz` (`finalization.ts`). The command line checks a file input against the Data library type by exact match (`mcp/pipeline-inputs.ts`). So a Plugin declaring `gz` or `fna.gz` refuses NCBI's own reference file, and only `fasta.gz` works. Version 1.0.3 of this Plugin declares `fasta.gz`. Versions 1.0.0 to 1.0.2 were local builds that stopped at this check, and none of them read data. No core code was changed here.
