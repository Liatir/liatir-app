# 60 · two-form test in the 1–3 Mb stretch

24 December 2026 · **Both forms persist** · Exploratory · Rules fixed before any new data · [Study](../../../report/60.md) · [First test, failed](../README.md)

## Question

Some *Adineta vaga* DNA molecules carry a segment that other molecules lack. Ordinary inheritance can cause that, because the animal has two copies of each chromosome and the copies can differ. In line D5C3 the two copies have become identical from 1 to 3 million letters on chromosome 6. An inherited difference must end there with **one** form. If molecules with and without the segment **both** persist at generations 45 and 81, simple inheritance does not explain that segment.

**This test is exploratory.** The first test failed and stays failed. The stretch was chosen after seeing its results. The markers that define the stretch come from the same four libraries that are scored below. When the rules were fixed, no segment had been examined in any library.

## Result

**Both forms persist on the single remaining chromosome copy at all 13 candidate loci.** The verdict comes from the rules below, unchanged since commit ac4c877a. Ordinary inheritance predicts one form.

| | Loci | Both forms in D5C3 at generations 45 and 81 |
| --- | ---: | ---: |
| Candidates | 13, all measurable | **13** |
| Ordinary controls | 28 | 1 |

**Added on 25 December.** The rule counted a shallow locus when both forms were seen there. By depth alone, 11 of the 13 candidates count and all 11 keep both forms. The verdict stays the same.

One-sided Fisher p = 8 × 10⁻¹⁰. All 41 loci also show both forms in both H3C4 samples, where two copies remain.

**Why ordinary inheritance does not fit here.** No trace of the lost chromosome copy was detected in the D5C3 samples. The simplest reading is that all sampled animals descend from one animal in which the two copies had become identical. That animal could pass on only one form of each segment, so the second form appeared later, at 13 separate places. This supports the conjecture that the two forms are made anew. It does not show how.

**How the stages went**

| Stage | Outcome |
| --- | --- |
| Long reads | 39,087 distinct molecules in the stretch. 98% fit one chromosome copy or the other. 13 candidate loci (20 sites) and 28 control loci (103 sites) |
| Founding clone, generation 0 | 13 of 13 and 28 of 28 confirmed |
| Descendants | Table above |

**Checks after the verdict**

- **Contamination and mix-ups.** At the 27 controls that kept one form, the form of the lost copy has 0 fragments in both D5C3 samples, against 9,860 of the kept form. DNA from other lines cannot supply segments at 5–34% of molecules.
- **The right chromosome copy.** In D5C3, 623 segment fragments carry markers of the retained copy and 1 carries markers of the lost one.
- **An odd number, explained.** At some loci, short words of the lost copy still turn up in D5C3. Step 1 alignments, which use no such words, show the lost copy at 0.0–0.7% of reads beside the candidates, against 44–47% in H3C4 ([beside.tsv](results/beside.tsv)). The likely reason, not checked directly, is that those words also occur elsewhere in the genome, in sequence that the haploid reference lacks. The verdict does not depend on them: they can only leave a fragment unassigned or count it against a candidate.
- **The failed control** (1,176,890) also has many lost-copy words while the alignments show that copy absent, so repeated words are a likely cause. It still counts against the test, as the rules require.

**Observations, not tests.** These were noticed in the results and had no rule in advance.
- Segments are the rarer form nearly everywhere: a median of 7% of long molecules on each chromosome copy, and 7–14% in the five short-read libraries. Eleven of 13 are on both copies.
- All 13 loci have a larger segment share in D5C3 at generation 45 (median 13.9%) than at 81 (7.0%). Something shared by the whole sample could do this, such as the proportion of eggs, or library preparation.
- The two ends of the candidate segments resemble each other in opposite orientations. Eleven of the first 24 positions share one letter in over 45% of 40 ends. None do in 206 control ends. Anthropic describes such a motif genome-wide.

**What this does not show**
- One stretch of one line. It is exploratory, and Anthropic may have used the same stretch. Its own test of this kind was inconclusive because one of 16 regions supplied nearly all the reads.
- Loci in one stretch share one history. The p value describes the contrast between candidates and controls here, not the whole genome.
- Nothing here shows cutting, when it happens, or whether egg cells keep the segments. Repeated insertion at the same places would also give two forms, though it is a less simple explanation.

**Next, done on 25 December.** The [same test on other lines](../other-lines/README.md) that lost a chromosome copy elsewhere. It ended unresolved as first written, and a second analysis of two more lines was positive.

## Rules

All limits are in [rules.js](src/rules.js). Changing one is a new analysis.

1. **Find sites in long reads** (PacBio HiFi run SRR35653256, mean 16,700 letters). Each read is assigned to the chromosome copy D5C3 later retained or to the one it lost, from step 1's markers. A **candidate** has both forms on the retained copy: at least 4 molecules and 3% each, among at least 20. An **ordinary control** has one form on each copy (at least 95%), so inheritance alone predicts that D5C3 keeps one.
2. **Exclude** segments outside 100–10,000 letters, changes in repeat length, unusual depth, other rearrangements, junctions that are not unique in the genome and sites without markers beside them. Sites within 20,000 letters form one locus and count once.
3. **Stop** unless at least **5 candidate loci and 5 control loci** remain, or if over 20% of the long reads fit neither copy.
4. **Confirm in the founding clone** (SRR13348929, generation 0). Both forms must be there, for candidates on the retained copy itself. Stop unless 5 and 5 remain. The Plugin refuses to open a descendant library before both stops are passed.
5. **Count in the four descendants.** A form is recognized by exact 25-letter words that cross its junction and occur nowhere else in the genome. No alignment is involved, so neither form is favored by the reference. A read pair counts once and copies are removed. Both forms persist when each has at least 3 fragments and 2% in **both** D5C3 samples, with the rarer form on the retained copy.

| Result | Condition |
| --- | --- |
| Both forms persist | At least 50% of measurable candidate loci, at most 20% of controls, one-sided Fisher p < 0.01 |
| Second form disappears | At most 10% of candidates, controls valid |
| Controls failed | More than 20% of ordinary controls also seem to persist |
| Unresolved | Anything else, or fewer than 5 measurable loci |

A candidate whose rarer form would give fewer than 6 expected fragments is unmeasurable, not negative.

**What a result can mean.** Persistence would be evidence against simple two-copy inheritance in one stretch of one line. It would not show cutting, its timing or the cells involved, and it would need independent regions and lines before publication. Disappearance would not reject the genome-wide conjecture. Anthropic may have used this region among its [16 unidentified ones](https://conjectures.claude.com/genome-gazing/60).

## Checks before real data

[fixture.mjs](fixture.mjs) builds artificial reads on the real reference stretch and markers, with 32 planted features. [check.mjs](check.mjs) compares the answers. Everything ran in released Liatir 1.2.0 with this version of the Plugin.

- 9 of 12 planted candidates and 10 of 10 controls qualified. The three misses have a form in 8–10% of molecules, at about a third of the real depth.
- None of the 4 repeat-length changes or 3 segments limited to the lost copy became a candidate. One very rare form passed discovery by chance and was removed by the founding clone.
- When both forms were made to persist, 9 of 9 candidates and 0 of 10 controls persisted. When one form was removed, 0 of 9 did. 0.3% of molecules from the lost copy were mixed in.

An earlier run exposed two faults, both corrected before these numbers: words that lay beside a junction without crossing it, and artificial reads that never started inside an added segment. It also led to the retained-copy requirement in rule 4.

## Computing

Everything ran in Liatir 1.2.0 on a rented RunPod server (32 processors, 128 GB) with the [server scripts](server/). The Plugin bundle had SHA-256 e92a750eb07ecb31640dfe93e9c67200bd8a28bf55b33a49e82674e5d406efe4.

- **Machine check passed.** Library H3C4-68 was aligned there again with the [step 1 Plugin](../plugin/src/index.js) and the same 6 threads. All 50,828,428 alignment records are identical to the local ones (SHA-256 of the records dd819b6b1fbcbfb15e3492d3c187e8e9226014ec7a0ffd184c761b68de65f30a). It took 46 minutes against 4.6 hours at home.
- **Four downloads arrived damaged and were caught by their published MD5.** When its storage drops a connection, the EBI server writes its own XML error message (about 200 bytes) into the data, and the download tool accepts it. Replacing those bytes restored the published MD5 of every file ([record](results/downloads.txt)). No damaged file was analyzed.
- **Time.** Alignment of the long reads 24 minutes, site discovery 1, founding clone 10, four descendants 5 in parallel.
- **Cost.** About $2.80 of the $50 ceiling. The server and disk were deleted on 24 December after the copies were verified.

Side figures come from [shares.mjs](shares.mjs) and [beside.mjs](beside.mjs), run outside Liatir on its saved outputs. The word lists of every site are in results/sites.json.gz.

Build this directory beside `plugin/`, whose file helpers, inputs and reference preparation it imports. Stages, in order: `long`, `sites`, `count` with `label=ancestor`, `confirm`, `count` for each descendant, `decide`.
