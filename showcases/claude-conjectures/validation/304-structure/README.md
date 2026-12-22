# Conjecture 304 · structural evidence trail

21 December 2026 UTC · [Findings](../../report/304-structure.md) · [Local replay](../../structure/304/README.md) · [Checklist](../../../../.context/history/claude-304-2026-12-22/claude-304-structure.md).

## Scope and searches

The [local lock](lock.md) was written before reference retrieval, after the annotation pilot. Its digest is recorded in the [environment](environment.json). It is a dated working record without external timestamp certification. The thresholds are screening choices. No change was made to improve the yield. The 35-base and 3 kb guides come from the mammalian section of [version 1](https://conjectures.claude.com/data/c/304/v1/page.json). Its digest matched the earlier review. The human implementation is unavailable. This is a new selection experiment, with no attempt to measure editing.

[Requests](requests.csv) include exact public API parameters and unsuccessful requests. The three Life Sciences services still had no callable tools. GitHub’s public tree for [Conjecture Lab](https://github.com/LBD-Literature-Based-Discovery/conjecture-lab/tree/e6b53062d930d37af495d4ac9aafb7b9369d1ba5) was complete at the same revision as the pilot, with no path naming 304. The [earlier multi-case interest](../../report/304-literature.md) remains relevant. [NYU](https://ben-tenoever.github.io/grants/conjectures.html) lists 304 under Nathaniel Landau and Benjamin tenOever as editorial matches. Its [catalog](https://ben-tenoever.github.io/grants/data/conjectures.json) has bt false. Neither confirms the status of any lab.

Additional web searches used these strings.

- `"retrocopies" "304" ADAR RNA edits conjecture validation independent 2026`
- `Schloissnig Pani structural 1019 ONT T2T-CHM13 v2 reference GENCODE retrocopies Vienna`
- `GENCODE v44 annotation human transcript sequences hg38 UCSC hs1 to hg38 liftOver chain`
- `gencode human pseudogene parent gene file download GRCh38 pseudogene.org gencode v44 parent names pseudogene assignment Ensembl human`
- `site:genenames.org gene group id HGNC gene_group_id complete dataset group symbols data format`
- `site:genome.ucsc.edu chain format query strand reverse coordinate chain alignment`
- `"processed pseudogenes" "216" "203" Schloissnig Vienna single exon SVAN long-read processed pseudogene single exon annotation 1kg`
- `"SVAN" "single-exon" retrocopies Vienna Schloissnig annotation limits detection retrocopies missed duplications study long reads`

Europe PMC gave 57 [hits](search-hits.csv) on the broad query containing A-to-I. No literal ADAR, ADAR1, ADAR2, RNA editing, A-to-I or A-to-G terms matched the title and abstract text in the local case-insensitive check. Broad punctuation-bearing queries can be noisy. The narrower ADAR and RNA editing search returned zero. The annotation query returned six. The [2011 fly study](https://doi.org/10.1093/bioinformatics/btr280) cautions that a partial DNA duplication can mimic an RNA-derived copy. The [T2T preprint](https://doi.org/10.21203/rs.3.rs-7991770/v1) highlights secondary DNA propagation. These abstract-level leads motivate exclusion checks. Neither supplies validation of Vienna events. No direct independent result surfaced in this refresh. Private work, unindexed cases and terminology gaps remain possible.

## Input verification

The existing [Vienna annotation](../304-pilot/transfer.csv) was reused by SHA-256. No sample columns. The [reference register](references.csv) and [transport record](transfer.csv) cover 339,677,301 unique additional bytes. A repeated transcript transfer produced the same digest and the duplicate was discarded. No bulk sequencing, individual genotypes, genome FASTA or raw reads. The release transcript file is a public reference. It contains no cohort sequencing reads.

- GENCODE 44 chromosome models and mature transcripts were checked against [EBI MD5SUMS](https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_44/MD5SUMS). A Linux connection to EBI failed on the models. The Windows transfer succeeded. IDs and exon sums resolved 2,517 selected models. The alternative-gene scan covered 252,835 reference entries.
- UCSC on the Windows Python certificate path failed verification. Linux curl succeeded over verified HTTPS. Directory checks on hg38/database/md5sum.txt and hs1/database/ returned 404. See [hs1 sizes](https://hgdownload.soe.ucsc.edu/goldenPath/hs1/bigZips/md5sum.txt), [forward](https://hgdownload.soe.ucsc.edu/goldenPath/hs1/liftOver/md5sum.txt), [return](https://hgdownload.soe.ucsc.edu/goldenPath/hg38/liftOver/md5sum.txt), [RepeatMasker annotation](https://hgdownload.soe.ucsc.edu/goldenPath/hg38/bigZips/md5sum.txt) and [chain format](https://genome.ucsc.edu/goldenpath/help/chain.html). The scan observed 1,238,995 SINE/Alu rows. The [duplicated block table](https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/genomicSuperDups.sql) has a local digest only. Its legacy hg38 content cannot exclude every new or complex duplication.
- The [HGNC dataset](https://www.genenames.org/download/statistics-and-files/) matched the object MD5 header. This URL is mutable. [Groups](https://www.genenames.org/data/genegroup/) reflect related functions as well as homology. Missing or shared membership blocks a claim of clean separation. A different group would still require ancestry and source checks.

## Application evidence

The [manifest](plugin-manifest.json) and [environment](environment.json) pin the new unsigned Plugin. The Linux executable digest matched the [pilot environment](../304-pilot/environment.json). [Runs](runs.json) retain separate workspace, pipeline, result, job and step IDs. The job label alone is reused. Each child and parent was matched to the saved execution index, step file and analysis run. There were no success logs or standard error. The two deliberate rejections had no result files. Their messages were bounded. Artificial markers were absent from the log directory and persisted Liatir records.

The [fixture](positive.json) had four strict positives and five relaxed positives among seven multi-hit records. It detected both arms on all four strict positives, then retained one after exclusions and zero after unshared group assignment. It also recovered a one-arm insertion and a two-arm deletion. This is a software check. No real positive or negative panel has calibrated accuracy. Separate [survey](structure.json) and [replay](replay.json) workspaces returned SHA-256 d4e21e582187d16cc48fca29ed84e9e6e5ceb2cef97f347f628315b0c12039fc. The two commands each took 33.43 seconds including app overhead. Measured Plugin times were 27.129 and 27.647 seconds, with peak process memory of 310,084 and 306,680 KiB. No whole-app memory measurement. Local cache reached about 404 MiB including the redundant transfer. External compute €0.

Use `python -X utf8 showcases/claude-conjectures/validation/304-structure/check.py` from the research worktree for an offline evidence check. The checker reads only the stored public records and study implementation. Application-wide `npm run test:verify` stopped at the prerequisite TypeScript compiler command because tsc is unavailable in this worktree. No core edits, installs, lockfile changes, publication or remote runs.
