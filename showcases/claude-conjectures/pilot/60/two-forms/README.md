# 60 · two-form test in the 1–3 Mb stretch

24 December 2026 · Rules fixed before any new data · [Study](../../../report/60.md) · [First test, failed](../README.md)

## Question

Some *Adineta vaga* DNA molecules carry a segment that other molecules lack. Ordinary inheritance can cause that, because the animal has two copies of each chromosome and the copies can differ. In line D5C3 the two copies have become identical from 1 to 3 million letters on chromosome 6. An inherited difference must end there with **one** form. If molecules with and without the segment **both** persist at generations 45 and 81, simple inheritance does not explain that segment.

**This test is exploratory.** The first test failed and stays failed. The stretch was chosen after seeing its results. The markers that define the stretch come from the same four libraries that are scored below. No segment has been examined in any library.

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

Discovery and counting run in Liatir 1.2.0 on a rented RunPod server. As a check of that machine, library H3C4-68 is aligned there again with the [step 1 Plugin](../plugin/src/index.js) and the same 6 threads. If its alignments differ from the local ones, work stops until the reason is known.

Build this directory beside `plugin/`, whose file helpers, inputs and reference preparation it imports. Stages, in order: `long`, `sites`, `count` with `label=ancestor`, `confirm`, `count` for each descendant, `decide`.
