# 304 · When a junction filter changes the measured signal

21 December 2026 UTC · [Design](304-benchmark.md#first-bounded-experiment-proposed-separately) · [Prospective rules](../validation/304-engineering/lock.md) · [Implementation](../benchmark/304/README.md) · [Evidence](../validation/304-engineering/README.md) · [Decision record](../../../.context/history/claude-304-2026-12-22/claude-304-engineering.md)

**A strict junction rule can lower the measured contrast by excluding changed copies.** In this artificial example it retained 8 of 16 target copies after two changes near a junction, down from 16 unchanged. The more tolerant rule retained all 16. The exact filter discarded all eight copies with only one junction. Each full copy had a second, unaffected junction. Scoring agreed with the known answer among the copies each method retained.

This is a demonstrated failure mode of the tested rule. Its occurrence in human data remains unknown. The experiment neither observed RNA editing nor tested inheritance. It cannot resolve the [two public estimates](304-claims.md) or establish which discovery rules generated them.

## Test and unit of analysis

The one-step Liatir workflow generated 48 templates, eight in each of six classes. It tested eight conditions on each template in both orientations. The 768 presentations yielded 384 orientation pairs. The two orientations had to give the same answer after normalization. Each pair counts once. The primary comparison uses **16 templates** with a pair of inverted repeats in the parent, including eight copies retaining just one of the two repeats. Each repeat is called an arm. The same 16 templates occur in every row. The smoke set, orientations and second workspace contribute no extra observations.

A junction is the join where two sections of the parent transcript meet. Both methods used the same parent selection, competing genomic explanations, orientation handling and final scorer. The strict rule requires an unchanged 32-letter window across at least one junction. The alternative allows up to three local errors with at least twelve aligned positions on each side. Arm coverage also differs. Keeping the strict junction while switching only the arm check gave the same class counts as the strict method in every condition. The missed partial copies already lacked any raw exact junction hit. This localizes their loss to the junction requirement.

## Prespecified comparison and controls

Correct structure requires the right parent, orientation and retained arm count. The contrast is in percentage points. A dash excludes the gap condition from substitution scoring by design.

| Change on one target arm | Correct strict | Correct tolerant | Known contrast | Strict estimate | Tolerant estimate |
| --- | ---: | ---: | ---: | ---: | ---: |
| None | 16/16 | 16/16 | 0 | 0 | 0 |
| Two dispersed A→G | 16/16 | 16/16 | 3.75 | 3.75 | 3.75 |
| Two central A→G | 16/16 | 16/16 | 3.75 | 3.75 | 3.75 |
| **Two A→G near a junction** | **8/16** | **16/16** | **3.75** | **2.50** | **3.75** |
| Two central T→C | 16/16 | 16/16 | −3.75 | −3.75 | −3.75 |
| Two central changes of each direction | 16/16 | 16/16 | 0 | 0 | 0 |
| Two central A→C | 16/16 | 16/16 | 0 | 0 | 0 |
| Three-letter gap near a junction | 8/16 | 16/16 | — | — | — |

The primary loss was 8/16 versus 0/16, a 50 percentage point difference in retention on these deliberately constructed cases. Both methods retained 8/8 complete copies. Among the partial copies the counts were 0/8 and 8/8. The gap produced the same split. The central reciprocal values agree in magnitude. No near-junction T→C counterpart was included. We cannot establish directional asymmetry at the junction or creation of a signal from a balanced boundary condition.

## Why the estimate fell

For each copy, calculate 100 × (A→G count / available A − T→C count / available T) over the retained arms, then subtract the same quantity in the central unpaired segment. All central comparators were unchanged. Average across copies with equal weights. Pooling counts across copies would give greater weight to full copies.

Two changes among 40 available A positions give 5 points in a partial copy. The full copy has 80 positions and changes on just one arm, giving 2.5 points. The true average is 3.75. By dropping every partial copy in the boundary condition the strict rule leaves only the 2.5-point group. Thus selection accounts for −1.25 points and the scorer contributes zero. The change in measured magnitude depends on the association we constructed between exposure to the filter and the per-copy effect. Equal per-copy effects in both groups would remove this particular difference in means despite the losses.

| Boundary comparison | Retained | Full truth | Truth among retained | Measured | Selection shift |
| --- | ---: | ---: | ---: | ---: | ---: |
| Perturbed only, strict | 8/16 | 3.750 | 2.500 | 2.500 | −1.250 |
| Perturbed only, tolerant | 16/16 | 3.750 | 3.750 | 3.750 | 0 |
| Equal mix with unchanged, strict | 24/32 | 1.875 | 0.833 | 0.833 | −1.042 |
| Equal mix with unchanged, tolerant | 32/32 | 1.875 | 1.875 | 1.875 | 0 |

The mixed set counts one unchanged and one changed version of each template before selection. All unchanged versions survive. This further changes the share of perturbed copies among those retained. The proportions are experimental choices. Neither shift estimates a population correction factor.

## Other explanations and negative controls

- The isolated repeat controls were correctly classified in all 64 template-condition pairs and excluded from the paired contrast. Across all three spliced classes, strict accepted 176/192 and tolerant accepted 192/192. All assigned cases had the intended parent and orientation.
- Both branches rejected 64/64 intron-containing genomic examples and 64/64 copies carried within a larger duplicated block. Both abstained on 64/64 exact parent ties. The latter have no unique answer. The raw exact search had 304 hits across 384 pairs, including the block and tie examples. A matching junction alone cannot establish a distinct origin here.
- The 224 integer count checks cover 16 assigned paired templates × 7 substitution or unchanged conditions × 2 orientations, including assignments later lost by the exact rule. Selected truth and measured contrast agree for every evaluable comparison. Both deliberate input failures stopped the workflow without output. The replay produced identical count bytes.

## Limits and decision

The changes were placed deliberately inside the only exact window of each partial copy. The model uses perfect synthetic inverted repeats, a fixed three-section geometry, no background divergence and a single nonzero burden per change class. The alternative rule explicitly allows this burden. Parent ties are exact, the genomic competitors retain both introns and matching block flanks are perfect. These are easy negatives compared with partial genomic duplications or unrepresented alternatives. The logic shares a parent selector and scorer. It tests components of our earlier [structural screen](304-structure.md), with no direct replay of either public study. A repeat with the same seed checks determinism. The generator and checker share a process and assumptions. No independent truth authority, calibrated error bound or human prevalence follows.

**Continue only as a narrowly scoped methods question.** A useful next test would vary burden and distance independently of structure, mirror both directions at every distance, include nulls with equal and unequal effects per copy, and add partial genomic decoys, uncertain flanks and near-tied parents. Use independently prepared families and a separate key custodian. Choose one method on development cases before a fresh [qualification panel](304-protocol.md). Stop if extra recovery creates unbounded false assignments or if the effect requires these engineered conditions.

A publication case would need evidence that affected rules actually operate in the compared analyses and materially change the interpretation on matched events. Shared cases are valuable for that test. Claims about new families require separate evidence. Prioritize a verifiable route to those matched events before investing in scale. This small result alone does not justify a publication claim or reopening human outcomes. No larger test, acquisition or unmasking has started.
