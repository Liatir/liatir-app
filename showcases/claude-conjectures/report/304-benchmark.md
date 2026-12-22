# 304 · proposed blinded selection benchmark

21 December 2026 UTC · [Methods](304-methods.md) · [Decision rules](304-protocol.md). Design only. No generator, simulation, new analysis, holdout or approval to run. The two masked Vienna leads and 19 discrepancies are known development information.

## Objective and order

The question is whether changing bases can change a detector's decision to count the copy or the bases themselves. The paired comparison holds all other features of a constructed example fixed. Distinguish the sign of the bias from its size. An apparent null could follow from failure to map changed copies. An apparent excess could follow from preferentially retaining one type of change.

1. Qualify input handling, masking and expected direction on an artificial engineering set. The goal is to detect a broken measurement, including strand or denominator reversal.
2. Select a method on a separate development panel. Keep a qualification panel with distinct template families and independently documented real controls sealed. Choose one primary pipeline before opening qualification answers. Report all candidates on the common development panel.
3. At qualification, compare the chosen method to the locked baseline once. No choice among alternatives using held-out scores. A failed gate requires a documented revision and fresh holdout. Do not expose human substitution outcomes.
4. Only after qualification consider a dated biological test. The reconstruction universe should come from GRCh38 and GENCODE 44 or a documented source manifest. Use Vienna to test technical transfer to another catalog.

## First bounded experiment, proposed separately

Use 48 artificial parent templates, eight in each structural class below. Vary transcript length, unique flanking context and partner orientation within class. Use an unambiguous three-exon example for a simple positive and duplicated or partial examples that deliberately defeat naive rules. Include a variant with a deletion represented relative to the reference. No study sequences required.

| Class | Expected interpretation |
| --- | --- |
| Spliced copy with both partner segments | Same origin and two retained arms |
| Spliced copy truncated after formation of the parent fold | One retained arm, balance left and right |
| Spliced copy with a repeat lacking its partner in the mature transcript | Unpaired control |
| Partial genomic duplication with retained intron or adjacent flanking DNA | DNA origin or unresolved if distinguishing evidence is cut away |
| Secondary block containing a pre-existing processed copy | One prior RNA event, zero additional RNA origins |
| Similar genes or alternatively processed transcripts with indistinguishable retained sequence | Ambiguous unless independent features resolve it |

Create eight paired conditions for each template, then present both copy orientations. This gives 768 presentations from 48 templates, **not** 768 independent observations. Use predetermined positions in the parent and carry the same insertion boundaries across conditions. Where a target does not exist, mark that comparison unavailable and retain the structural test.

| Condition | Purpose |
| --- | --- |
| Unchanged | Recovery and false signal at baseline |
| Dispersed A→G in an arm | Loss away from a boundary |
| Clustered A→G in an arm | Local loss at a fixed burden |
| Clustered A→G near a junction | Dependence on the exact boundary gate |
| Matched T→C at comparable opportunities | Directional asymmetry |
| Balanced A→G and T→C per available base | Null with genuine sequence differences |
| Other substitutions at matched density | Generic divergence |
| Matched small insertion or deletion | Boundary shift and gap tolerance |

Propose five percent of eligible target bases for the first substitution stress, with exact integer edits and realized fractions in the hidden answer key. Treat it as a deliberately difficult fixture. Never fit a biological rate to it. Match mirrored conditions by local context, position and opportunity counts. Exclude impossible pairs from the paired metric with their totals. Require an evaluable count in each intended contrast. Verify that reversing the input orientation and normalizing back to the parent preserves the correct answer.

Build later qualification sets over a locked range of burdens including zero, low and high levels, multiple cluster widths, pre-existing divergence, copy age, clipping and small gaps. Cross location with direction rather than placing all changes of one type near boundaries. Balance expressed and alternative end models. Use independently prepared truth from a separate implementation and unrelated template families. Include deliberately corrupted keys and known failed controls. No parameter tuning on Vienna hit totals.

## Real controls and sampling frame

| Population | Sampling rule | Evidence required for a label |
| --- | --- | --- |
| Vienna | Account for all 76 multi-hit insertions, 127 one-hit insertions and 89 reference records. Keep invalid anchors, missing identifiers and repeated positions. | Independent assembly or original molecule support on both flanks, consistent orientation and parent assignment. Original labels describe ascertainment only. |
| One-hit discrepancy | Review every one of the 19 two-junction discrepancies alongside the other two strict junction cases and one-hit failures. Match comparison records on class, length, repeat content, mapping ambiguity and available parental exons. | Compare the production transcript model, alternative splice models and possible pre-existing DNA copies. Report one of supported, contradicted or unresolved for each explanation. |
| Outside the Vienna call set | Use a separate frozen assembly-based or independently curated event list, including potential missed insertions and difficult negatives. Crosswalk donors and actual supporting molecules first. | Document ascertainment independently of the detector. A second assembly of a shared donor tests detection, with no extra origin counted. Without such a list, estimate only conditional recovery. |
| Calibration positives | Include unambiguous spliced insertions from separate families spanning length and repeat classes. | Two resolved boundaries, collinear exon evidence and independent support against a genomic block. A literature call alone is insufficient. |
| Hard negatives and ambiguous records | Ordinary DNA blocks, carried processed copies, similar genes, isolated Alu, split hits within one exon, chimeras, orientation ties and missing models. | Require diagnostic flanking evidence or known synthetic construction. An absence of annotation is never a negative label. |

Use all records when feasible. If independent adjudication is limited, freeze random sampling probabilities by stratum for **both** screen-positive and screen-negative records before inspection. Include the 19 as a separate certainty stratum. Weight estimates by inverse sampling probability and report raw denominators. No population inference from an enriched difficult-case set alone. Mask the method's call during adjudication. Require an independent review of ambiguous labels before treating them as truth. Unavailable second review means provisional labels.

Deduplicate by both boundaries and origin history. Build connected groups of related records using ancestry, parent family, specimen, reused molecules and dataset derivation before assigning development, qualification or challenge. Preserve unrelated groups for tests. An enormous connected group can make a confirmatory split impossible. Do not break it to obtain a target count.

## Loss accounting and qualification

For each method retain a blinded flow through catalog inclusion, representation, parent assignment, junction recovery, arm pairing, arm coverage, ancestry and callable sites. Record every failure and the first exclusion. Repeat with one stage changed at a time and with interacting gates crossed. The informative comparison is the same known input at the same stage. Conditioning only on copies recovered by both methods can hide selection bias.

- **Detection.** Recall is recovered true events divided by all verified positive events. A false-positive rate uses all verified negatives. Precision uses all positive calls with truth available. Report abstentions separately and count abstentions on known positives as missed in end-to-end recall. For uncertain truth, bound recall by assigning unresolved failures to positives and unresolved successes to negatives, then reverse assignments for the upper limit. Apply equivalent worst-case assignments to error and precision. Report coverage and indeterminate fractions per stratum.
- **Attribution.** Measure correct origin, parent, strand, junction, structure class and recovered eligible A and T opportunities against their own known denominators. Report incorrect assignments separately from unavailable ones. Count a secondary duplication credited as another RNA event as a specific failure.
- **Bias.** Record paired changes in retention between baseline, A→G and mirrored T→C. Compare the estimated family contrast after selection with the exact truth on the full cohort. Also compare to the truth restricted to the selected cohort. Their difference separates compositional loss from scoring error. A missing contrast is unavailable, never zero.
- **Acceptance.** In the engineering set require exact recovery on deliberately unambiguous unchanged positives, correct orientation, correct denominator arithmetic and rejection or abstention on deliberate ties and corrupted inputs. Any leak, non-reproducible result or unexplained invariant failure stops release. This small set cannot certify a numerical error rate.
- **Sealed qualification.** Plan for an absolute selection and scoring bias allowance of one fifth of the [design margin](304-protocol.md#resolution-and-error-control) in total. Require a simultaneous 97.5% upper bound on the absolute end-to-end distortion within this allowance across prespecified null, directional and mirrored scenarios, without relying on cancellation of selection and scoring errors. Require the conservative interval to include losses from unresolved assignments. Check recall, false positives and coverage against the resulting bias and precision limits by stratum. Choose sample sizes on development evidence only. If the bound cannot be measured or is too wide, keep the method exploratory.

Freeze the generator, seed, truth procedure, strata, primary metric, scenario list, tolerances, models and exclusions before generating qualification cases. Keep keys isolated from Jobs, previews and Results. Preserve all failed tests. Nothing here authorizes access to real outcome sequences.
