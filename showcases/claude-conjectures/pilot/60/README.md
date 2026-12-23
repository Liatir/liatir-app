# 60 · step 1 in Liatir

22 December 2026 UTC · [Plan](../../report/60.md) · [Inputs](../../datasets/60/first-test.csv)

[Secondary measurement of the same alignments](paired-check/README.md#four-library-measurement) · [Four-library chromosome plot](../../validation/60/paired-check/four-chromosome.svg)

## What runs

One Node Plugin, **60 Chromosome 6** ([source](plugin/src/index.js)), run directly with `liatir run` in released Linux Liatir 1.2.0. It starts Liatir's bundled tools itself (bwa 0.7.19, samtools 1.24 and bcftools 1.24 from the Native Tools box), so every scientific step runs inside Liatir. Large intermediate files go to a working directory given as `scratch`. The run outputs (a JSON summary and a TSV table) are stored by Liatir as the run's result.

- **`stage=map`**, once per library ([map.js](plugin/src/map.js)). Refuses any file whose name, size or MD5 differs from the published record ([inputs.js](plugin/src/inputs.js)). Prepares the reference once, then runs `bwa mem` → `samtools fixmate -m` → `sort` → `markdup` → `index`, and reports `flagstat` and per-chromosome `coverage`.
- **`stage=markers`**, once ([markers.js](plugin/src/markers.js)). Joint `bcftools mpileup` and `call` of the four libraries on CP075497.1 (chromosome 6, 13,893,210 letters), `samtools bedcov` depth in 100 kb windows, then the scoring below.

The scoring rules (`RULES` in markers.js) were fixed before any read was mapped. A **marker** is a biallelic SNP with quality ≥ 30 that is heterozygous (alternative fraction 0.2–0.8, depth 0.5–2× the library's median) in both H3C4 libraries. A window is **lost** in D5C3 when at most 10% of its markers stay heterozygous, among at least 10 markers. The terminal interval runs in from a chromosome end over lost windows in both D5C3 libraries. Step 1 **passes** when exactly one end has an interval of at least 1 Mb, D5C3 keeps a median of at least 80% of markers heterozygous elsewhere on chromosome 6, and every library's median depth inside the interval is 0.8–1.25× its chromosome median (a loss by copying over, not a deletion). A boundary within ±0.5 Mb of 3.15 Mb is **recovered**. Further out, it is **recovered with a different boundary**. The pooled minor-allele fraction at markers inside the interval estimates residual mixed DNA, the floor for false support in step 3.

[Known-answer checks](check-analysis.mjs) cover a forward and a reversed interval, no loss, and a deletion that must fail: `node check-analysis.mjs`. They passed before the first real run.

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

## Liatir finding

Three functions in Liatir decide a file's type and disagree on `.fna.gz`. The Data library calls it `fasta.gz` (`dataFiles.svelte.ts`), the shared helper `gz` (`file-extensions.ts`), and run finalization `fna.gz` (`finalization.ts`). The command line checks a file input against the Data library type by exact match (`mcp/pipeline-inputs.ts`). So a Plugin declaring `gz` or `fna.gz` refuses NCBI's own reference file, and only `fasta.gz` works. Version 1.0.3 of this Plugin declares `fasta.gz`. Versions 1.0.0 to 1.0.2 were local builds that stopped at this check, and none of them read data. No core code was changed here.
