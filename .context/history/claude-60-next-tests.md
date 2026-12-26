# 60 · next tests

**Closed on 26 December 2026.** Both tests are finished and published. [Test 6](../../showcases/claude-conjectures/pilot/60/single-animals/README.md#result) was positive. [Test 7](../../showcases/claude-conjectures/pilot/60/single-eggs/README.md#result) gave one positive answer and one unresolved. What follows is the plan as it stood, with its progress.

**Plan of 26 December 2026** · [Living report](../state/roadmap/claude-conjectures.md) · [Decisions](../decisions/conjecture-evidence.md) · [Last test](../../showcases/claude-conjectures/pilot/60/long-molecules/README.md)

## Progress

Update this table, commit and push after each finished step. Mark a step done only with proof: a commit, a file or a check. For test 6 write the state, never the numbers.

| Step | State | Date | Proof | Spent |
| --- | --- | --- | --- | ---: |
| Plan written | Done | 26 December 2026 | This document | $0 |
| Test 6: Plugin and artificial animals | Done | 26 December 2026 | [Checks before the data](../../showcases/claude-conjectures/pilot/60/single-animals/README.md#checks-before-the-data): five artificial animals called right in Liatir 1.2.0, `recheck.py` agrees | about $0.60 |
| Test 6, step A: trial | Done: go on. Too few molecules for single sites, so all sites of an animal are counted together, as this plan foresees | 26 December 2026 | Records with checked hashes in `E:/liatir-60/private/single-animals/trial` | about $6, with the genomes of the other animals |
| Test 6, step B: rules published | Done, before any animal that finds or decides was opened for segments | 26 December 2026 | [Rules](../../showcases/claude-conjectures/pilot/60/single-animals/README.md#rules), in the commit that added this line. Bundle SHA-256 `ea51cafa…c715a` | |
| Test 6: run and separate recount | Done. All 13 animals were read, the decision ran once in Liatir and `recheck.py` agrees | 26 December 2026 | Records with checked hashes in `E:/liatir-60/private/single-animals/records`, checks in `logs-private` | about $2 |
| Test 6: shown to the owner | Done. They agreed to publish the answer to our question | 26 December 2026 | [Decision](../decisions/conjecture-evidence.md) | |
| Test 6: published | Done, after a last look for a publication by the producers of the data (none found) | 26 December 2026 | [Result](../../showcases/claude-conjectures/pilot/60/single-animals/README.md#result), in the commit that added this line | $0 |
| Test 7: rules published | Done, before any line was opened for segments. The first question cannot be decided: one new place is left where 3 lines are needed. The second can: 19 lines are deep enough, 15 needed | 26 December 2026 | [What depth and markers already tell](../../showcases/claude-conjectures/pilot/60/single-eggs/README.md#what-depth-and-markers-already-tell), in the commit that added this line. Bundle SHA-256 `1ecff277…4877de` | |
| Test 7: run and separate recount | Done. The share of the segments is kept in 20 of 20 lines. Two genomes in each egg: unresolved, as announced | 26 December 2026 | [Result](../../showcases/claude-conjectures/pilot/60/single-eggs/README.md#result), in the commit that added this line. 38 of 38 libraries without errors, `recheck.py` agrees ([log](../../showcases/claude-conjectures/pilot/60/single-eggs/results/run.txt)) | about $6 |
| Public page, living report, decisions and status updated | Done for both tests | 26 December 2026 | The commits that published them, `syngraphe check --strict` without problems | |
| Servers, disks and temporary key deleted | Done | 26 December 2026 | A fresh list of the account shows only the seven stopped CellGemma Pods | |

- **Servers and disks on now:** none. The four of this plan, all in EUR-IS-1 and without a network disk, are deleted: `liatir-60-dev`, id `hrnl7js2lu4tak`, $0.368 an hour; `liatir-60-trial`, id `2x79frh1yc5fni`, $1.472 an hour; `liatir-60-nord`, id `1ut78qr45s1snu`, $0.736; `liatir-60-longa`, id `y2o3yf85bxub3s`, $0.736.
- **Spent:** $15.39 of $40, from the account balance at 06:51 UTC.
- **Next action:** none in this plan. The genomes, segment letters and molecule lists of test 6 stay in `E:/liatir-60/private/single-animals`. One reported extra of the plan was not done: whether segment ends found in *A. vaga* also mark the segments of the wild animals.

## Start here

1. Work in `C:\Users\loren\Documents\GitHub\liatir-conjectures`, branch `research/claude-conjectures`. Publish with `git push origin HEAD:main`. Leave the `liatir-stack` and `liatir-60` checkouts alone.
2. Read *Resume here* in the living report, then the README of the last test.
3. Do test 6, then test 7. Each has its own stop rules.
4. Answer the owner in short, plain Italian.

**Approved by the owner on 26 December**

- **Up to $40 on RunPod for this whole plan**, without asking again. $42.27 was on the account. Say the hourly price in chat before creating a server. At the ceiling, stop and report.
- **All computing runs on RunPod, even small jobs**: artificial data, trials, side figures. Only editing, commits and repository checks run on the owner's computer.
- **Results from the Sanger animals (test 6) stay off `main` until the owner has seen them.** See [Private results](#private-results). Test 7 can be published as before.

## What is still open

Molecules with and without a segment sit on one inherited chromosome copy. That is shown in six lines, all from one clone and one laboratory. Two questions matter most:

1. **Between animals, or inside one animal?** Every sample so far is a culture of many animals. Two groups of animals, with and without the segments, would look the same.
2. **Is it only this clone?**

## Ideas considered

| Idea | What it could decide | Choice |
| --- | --- | --- |
| **Single wild adults, long reads** (PRJEB63369) | Both open questions at once | **Test 6** |
| **The other lines grown from one egg** (PRJNA929432) | Whether our two unplanned findings hold as a planned test. Same clone | **Test 7** |
| DNA contacts inside nuclei of the pure clone (Hi-C, SRR13348925) | Whether segments on different chromosomes share a nucleus. Anthropic saw this in wild mixtures and lists this library without a separate result | Third, only after a positive test 6 |
| Three *Macrotrachela quadricornifera* clones (PRJNA773114) | Another species, but short amplified reads that Anthropic already used | Fallback if test 6 is too shallow |
| Eggs against animals (PRJNA558051) | Germline or body. One egg library, already compared by Anthropic | No |
| Free cut pieces | Cutting. Anthropic found them in 25 of 28 runs, and sample preparation can release them | No |
| The cutting enzyme, by sequence or structure | Mechanism. Over 100 of Anthropic's predictions, mostly about mechanism, failed | No |

## Test 6: does one adult animal hold both forms?

**Why it is decisive.** One animal grows from one egg. If one adult has molecules with and without a segment on the **same chromosome copy**, the difference arose inside that animal. Anthropic did not use these data, and says that its counts "are of molecules, not cells".

### Animals

PacBio Revio reads (long and accurate, mean 8,200–9,900 letters), one run each. The archive registers every sample as `WHOLE ORGANISM`, `adult`, with its own specimen number, from water holes on glaciers in Svalbard and southern Norway.

| Group | Role | Runs (billion letters) |
| --- | --- | --- |
| *Macrotrachela* AUS9, *Philodina* SVEN1 | **Trial**, never in the decision | ERR15551155 (21.9), ERR15611238 (14.4) |
| *Adineta* NORD6 | Finds the sites | ERR15551156 (23.0) |
| | Decides | ERR15551149 (22.1), ERR15551150 (20.4), ERR15551152 (19.4) |
| *Macrotrachela* LONGA1 | Finds the sites | ERR15551154 (21.2) |
| | Decides | ERR15551147 (19.1), ERR15551157 (16.2), ERR15611235 (14.1) |
| *Adineta* AUS7 | Finds the sites | ERR15551151 (20.2) |
| | Decides | ERR15611236 (14.2), ERR15611234 (12.5) |
| **Tardigrades**, *Fontourion glaciale* (taxon 2772429) | Comparison: finds, then decides | ERR15551148 (20.7), ERR15611237 (14.5) |
| *A. vaga*, founding culture | Checks the new method on known places | SRR35653256 |

About 68 GB of `fastq.gz` for the animals and 27 GB for *A. vaga*. The Sequel IIe runs of the same animals are short quality checks: do not use them.

**Tardigrades** came from the same project and glaciers and were sequenced in the same way. If amplification or sequencing created the two forms, they should show them too. They are a check of the laboratory method, not proof that tardigrades never remove DNA.

### Design: find in one animal, decide in others

This repeats the logic of the earlier tests, with animals in place of lines.

1. In the first animal of a species, build its genome from its own reads and find the sites.
   - **Candidate:** both forms on one chromosome copy.
   - **Control:** an ordinary difference, one form on each copy.
2. Lock the list of sites.
3. Look at the same sites in the **other** animals of that species. Depth alone decides which sites count.

If the forms are made again in every animal, the others show both at the same places. A rare mutation, an amplification error or a mistake in the assembled genome would not repeat.

### Traps, and the rule against each

| Trap | Rule |
| --- | --- |
| A sample holds more than one animal | Never more than two versions of a place, beyond the error rate. Report which animals of a species are the same clone. Clones pooled in one tube would stay invisible: say so |
| Tiny amounts of DNA are usually copied before sequencing. The archive does not say if they were | Reads with the same two ends, within a few letters, count once |
| Copying can skip a stretch and fake a molecule without the segment | The main count uses only sites where the **rarer** form **carries** a segment whose letters exist nowhere else in that genome. Copying cannot invent it |
| Copying can join two molecules | Measure how often one read switches chromosome copy. Molecules that switch do not vote |
| A hidden extra copy of the place | Rarer form under 25%. An extra copy in every cell gives a third or more. Normal depth, 0.5–1.5 |
| Another piece of DNA that matches beside the site (the false locus of the last test) | Molecules with and without the segment must reach equally far on both sides |
| Bacteria and food in the sample | Keep long assembled pieces that have the main depth and two chromosome copies |

### Step A: trial, at most $5

Two animals that never enter the decision, plus *A. vaga*. It sets the limits and can end the test. Go on only if:

- the method, without knowing the lines, finds at least 80% of the *A. vaga* loci already confirmed;
- no trial animal shows a third version of a place;
- after removing copies, at least 40 independent molecules per chromosome copy remain at a typical place;
- the assembled rotifer genome is mostly in pieces of at least 100,000 letters.

**The likely failure is depth.** If these genomes are as large as that of *A. vaga* (about 100 million letters), 60–115 molecules cover each chromosome copy before copies are removed. A form at 5% then gives three to six molecules per site. If the trial shows too few, choose a count over all sites of an animal instead of single sites, **before** the rules are published.

In the other 11 rotifers and the tardigrades, the trial may read depth, relatedness and copies, never segments.

### Step B: publish the rules, then run

Publish the README and code of a new `single-animals` directory, beside `long-molecules`, before opening the animals that find or decide. Say that the limits came from a trial on two excluded animals whose numbers are not shown yet. Starting values, final after the trial:

| Result | Condition |
| --- | --- |
| **One animal holds both forms** | At least 5 deciding animals from 2 species count, each with 5 candidates and 5 controls. In 75% of them, at least 75% of candidates and at most 20% of controls have both forms on one copy. p < 0.01 in the exact test stratified by animal. Tardigrades stay at or under the control limit |
| **It does not** | The same animals count, and at most 10% of candidates have both forms |
| **Unresolved** | Anything else |

- **No second set of rules on these animals.** Two earlier tests stopped for too few places and needed one.
- **Second question, planned:** are neighboring segments kept or missing together on one molecule? Use the rules of the last test.
- **Reported, not decided:** whether the rare segments of one animal share one typical share, as a fixed group of cells would give, and whether segment ends found in *A. vaga* also mark the segments here.

### What a positive result would and would not mean

It would show that the forms differ **inside one animal**, in more than one species, with data from another laboratory. An adult can carry an egg or embryo, so the intact copies could sit there. That fits the idea and must be said. It would not show cutting, when it happens, or which cells differ.

## Test 7: other lines grown from one egg

Turns the two unplanned findings of the last test into a planned one, on lines not yet used for them. Same clone, so it adds firmness, not breadth. Start its downloads while the rules of test 6 are being written.

- **Data.** The short reads of PRJNA929432 ([list](../../showcases/claude-conjectures/datasets/60/lines.csv), 22 lines, 39 runs, 323 GB) and the founding culture. Leave out P500_C18_E3, where the findings were made, and report places already read apart.
- **Question 1.** Where a line lost one chromosome copy, do fragments with the segment ever show the lost copy? Two inherited genomes predict that they do. One genome predicts none. Anthropic's own test of this was inconclusive.
- **Question 2.** At each site, is the share in the line the same as in the founding culture, instead of 0% or 100%? Anthropic reported both forms in all 22 lines, not this comparison.
- **Reported, not decided.** Do all sites of a sample rise and fall together, as if one dial moved them?
- **Before fixing the rules**, estimate from depth alone how many sites and lines will count, and set the minimum from that.

## What to build

One Plugin per test, `60 Single animals` and `60 Single eggs`, beside the others in [pilot/60](../../showcases/claude-conjectures/pilot/60/README.md). Reuse before writing:

| Need | Existing code |
| --- | --- |
| Run tools in Liatir, trust only records made with the same rules | `other-lines/src/desk.js`, `plugin/src/tools.js` |
| Read long alignments, remove copies, find and qualify sites | `two-forms/src/reads.js`, `two-forms/src/sites.js` |
| Two-letter markers from long reads | `other-lines/src/markers.js` |
| Form of one molecule, both-forms and neighbor decisions, exact test | `long-molecules/src/molecules.js`, `long-molecules/src/decide.js`, `other-lines/src/decide.js` |
| Exact words in short reads (test 7) | `two-forms/src/words.js`, `two-forms/src/count.js` |
| Server setup, checked downloads, stage runner | `other-lines/server/setup.sh`, `other-lines/server/fetch.py`, `long-molecules/run.sh` |
| Decision checks, artificial reads, separate recount, figures | `check.mjs`, `fixture.mjs`, `recheck.py`, `figures.py` in `long-molecules/` |

**New for test 6**

- **Genome assembly.** Liatir has no assembler. Install hifiasm 0.25.0 on the server (MIT license, 5 MB, bioconda) with a recorded SHA-256, and start it through `Liatir.jobs.spawn`, which accepts any program on the server's path.
- **Chromosome copies from the animal's own reads.** Earlier code learned them from the copy a line had lost. Here, join markers that sit on the same read.
- **Copies of one molecule** with ends a few letters apart. The present code wants identical ends.
- **The equal-reach rule**, and several contigs instead of one reference.

**Checks before real data:** artificial animals with known answers, namely two forms on one copy, ordinary differences only, two animals mixed, skipped stretches from copying, and a false neighbor. After the run, a separate program must give the same counts.

## Running it fast

- **Server.** `cpu5g`, 32 processors, 128 GB, $1.472 an hour, up to 480 GB of disk, high stock in EUR-IS-1 on 26 December. Otherwise `cpu3g` at $1.28, up to 320 GB. For writing code and artificial data, `cpu5g` with 8 processors costs about $0.37 an hour.
- **Use several servers at once.** One per species costs about the same as one after the other and finishes sooner.
- **Finish the code before renting a large server.**
- **Assembly time is not measured.** The trial measures it. If it is slow, assemble from a fixed part of the reads and map all of them.
- **Downloads.** Check the published MD5 of every file. `fetch.py` handles the errors that EBI writes into data.
- **Memory.** Give Node `--max-old-space-size=48000`.
- **Copy selected alignments and full records home** and verify their hashes before deleting a server.
- **At the end** delete every server, disk and temporary key you made, and list id and price. The seven stopped CellGemma Pods are not part of this work: do not touch them.

| Step | Estimate |
| --- | ---: |
| Trial, with artificial data | $1.50–3 |
| Test 6, several servers | $4–7 |
| Test 7 | $2.50–4 |
| **Total** | **$8–14 of $40** |

The rest is for repeats and, after a positive test 6, for the Hi-C idea. That idea needs its own published rules.

## Private results

The study page of PRJEB63369 calls it a "pre-publication release" and points to the Sanger Institute's data policy, which rests on the Fort Lauderdale principles: whoever produced the data normally publishes the first broad analysis. We found no embargo written for this project. The owner does not contact data holders.

- Keep records, figures and numbers of test 6, trial included, in `E:/liatir-60/private/single-animals`. Do not commit them, not even locally, because the next push would publish them.
- In `.context/`, write only that the test is finished and waits for the owner.
- Give the owner the result in chat and ask what to do. Recommend publishing only the answer to our question, never the assembled genomes, with credit to the Sanger Institute and the accession numbers.
- First check again whether the producers have published. On 26 December neither Europe PMC nor PubMed Central held a paper that names PRJEB63369, and ENA held no assembly for these five rotifers. The newest population study of bdelloids ([Pieszko et al., December 2026](https://doi.org/10.1073/pnas.2620570123)) names another project, PRJEB39969.

## When it ends

- **Test 6 positive:** the strongest result of the study. Propose to the owner a short scientific report covering all tests, the failed and unresolved ones included.
- **Test 6 negative or unresolved:** say so just as clearly. Test 7 still stands on its own.
- **Always:** update the living report, the decision record and [project status](../state/current.md), run `syngraphe check --strict`, and move this plan to `history/`.
