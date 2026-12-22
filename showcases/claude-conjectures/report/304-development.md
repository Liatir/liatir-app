# 304 · Can the mix of one-arm and two-arm copies explain the gap?

22 December 2026 UTC · [Source checks](../validation/304-development/sources.md) · [Prospective rules](../validation/304-development/lock.md) · [Workflow](../benchmark/304-development/README.md) · [Evidence](../validation/304-development/README.md) · [Decision record](../../../.context/history/claude-304-2026-12-22/claude-304-development.md)

**Changing only the shares of the two published arm classes cannot explain the difference.** Even allowing different weights for A and T and rounding in the favorable direction, the audit's within-class rates imply an upper bound of **1.99 percentage points**. Anthropic's reported directional rates imply at least **8.90 points** under ordinary rounding. The shortfall is at least **6.91 points** under this restricted model. Changes in which families or positions enter each class remain possible.

The artificial test also rejects a general 33% correction. Holding the loss of cases constant, the distortion ranged from one third to zero in the primary comparisons. Both tested methods misidentified the origin or parent in two deliberately difficult controls. **Neither is ready for human outcome analysis.**

## What the public numbers constrain

A hairpin has two complementary sections called arms. A DNA copy may contain one or both. The reported contrast is the percentage of eligible A positions changed to G minus the percentage of eligible T positions changed to C. A difference of one percentage point means one additional change per hundred eligible positions at the same comparator rate.

The [dossier](https://conjectures.claude.com/data/c/304/v1/page.json) reports 11.4% versus 2.4% in 89 copies. The [public audit, Module 1 and its first chart](https://spond.github.io/CV.js/blog/2026-12-20-human-retrocopy-inherited-adar-edits-conjecture-304.html) reports 3.1043% versus 2.7607% in 1,564 copies. These are reported summaries. Our Liatir [arithmetic check](../benchmark/304-development/plugin/src/public.js) uses those summaries and the following audit strata. It does not reconstruct the underlying observations.

| Audit class | Copies | A→G (%) | T→C (%) | Reported contrast (points) |
| --- | ---: | ---: | ---: | ---: |
| One arm | 569 | 4.37 | 4.13 | 0.2396 |
| Both arms | 995 | 2.76 | 2.39 | 0.3668 |

**Bound.** If the within-class rates stay fixed, any nonnegative mixture lies between the two class rates for each direction. With half a last printed unit allowed for rounding, A→G cannot exceed 4.375% and T→C cannot fall below 2.385%. Their difference is at most 1.990 points. This deliberately relaxes the need to use the same weights. Under a common mixture of the reported contrasts the upper bound is only 0.36685. For Anthropic the minimum is 11.35 − 2.45 = 8.90 points. Even the A→G rate alone differs by at least 6.975 points. These are bounds from printed precision, **not sampling intervals**. They assume the chart and text refer to the displayed classes and quantities. If the underlying site definitions or within-class rates change, the bound no longer applies.

### Which weights would reproduce the audit?

One-arm copies account for 36.38% of the reported copies. Suppose the published stratum values were arithmetic means with equal weight per copy and no missing measurements. The aggregate would have to be their copy-count-weighted mean. Compare the ranges after propagating rounding.

| Quantity | Expected with equal copy weights | Audit aggregate | Implied one-arm weight if mixed linearly |
| --- | ---: | ---: | ---: |
| A→G (%) | 3.3407–3.3507 | 3.1043 | 21.07–21.70% |
| T→C (%) | 3.0180–3.0280 | 2.7607 | 21.01–21.59% |
| Difference (points) | 0.32047–0.32057 | 0.3436 | 18.16–18.32% |

For each row, solve w = (total − both) / (single − both) over the corners of the reported rounding intervals. The equal-copy model fails every row. The directional ranges overlap each other and are disjoint from the contrast range. These are necessary marginal ranges under the specified model. Different numbers of eligible A and T sites can produce different weights. A contrast between two pooled rates need not be a weighted average of contrasts. Missing sites, changes in inclusion or different estimators could also matter. This does **not** show that any reported arithmetic was erroneous. Neither the actual weights nor the raw denominators are identified.

### Hypothetical overlap only

Suppose all 89 cases were nested in the larger panel with identical measurement rules. Give them fraction f of the eligible sites in each direction and the published nine-point contrast. Then the remainder must have contrast (0.3436 − 9f) / (1 − f). If the remainder is nonnegative, the break-even share is about 3.8% (3.775–3.861% allowing rounding). This assumption is unverified.

| Hypothetical share f | Required remainder (points) | Rounding range |
| --- | ---: | ---: |
| 1% | +0.2562 | +0.2551 to +0.2572 |
| 89/1,564 ≈ 5.69% | −0.1787 | −0.1848 to −0.1726 |
| 10% | −0.6182 | −0.6294 to −0.6071 |

The middle row uses a copy fraction solely as a stress scenario. Neither equal site shares nor nesting was established. A small subset with a large contrast could coexist with a much smaller overall estimate. The two public findings cannot be reconciled or rejected by subtraction alone.

## Controlled development experiment

The [earlier diagnostic](304-engineering.md) placed changes where the exact match would break. It also gave each partial copy twice the per-copy effect of a full copy. The new panel varies these properties separately. Each comparison uses 12 new synthetic parents, each with a full and a partial copy. The 3,168 presentations include repeated conditions, reverse orientations and challenge controls. They do not represent 3,168 independent families. The 90 comparisons reuse the same partial copies across full-copy alternatives. The repeated run checks determinism.

For each copy calculate the A→G rate minus the T→C rate over retained arms. The unpaired middle segment has zero changes by construction and is checked. Give each copy equal weight, or pool the counts separately for A and T before division. Within each family the full copy contains twice as many eligible sites as the partial copy. Arm lengths vary between families. All values below are Liatir outputs in percentage points, rounded to three decimals.

| Two A→G changes near the first tested junction | Strict retained | Known → strict, equal copies | Known → strict, pooled sites | Tolerant retained |
| --- | ---: | ---: | ---: | ---: |
| Fixed two changes per copy | 12/24 | 4.737 → 3.158 | 4.167 → 3.125 | 24/24 |
| Two extra changes far from the other junction in full copies | 12/24 | 6.316 → 6.316 | 6.250 → 6.250 | 24/24 |
| Two extra changes near the other junction in full copies | 0/24 | 6.316 → unavailable | 6.250 → unavailable | 24/24 |

In the first two rows the strict filter lost the same 12 partial copies. The proportional drop in the first row is one third with equal copies and one quarter with pooled sites. Within-family rates are equal in the second row, so losing all partial copies changes neither mean. The third row eliminates both usable junctions. Calling the missing estimate zero would be wrong. The tolerant method returned truth in these three two-change comparisons. All evaluable selected estimates equal the truth among the selected observations.

**Distance and burden.** With two changes per copy, starting 15 letters inside the target arm still left the strict rule with 12/24, while starting 17 or 60 letters away gave 24/24. Drawing two positions on the constructed target gave 20/24. Four changes starting at position 2 exceed the tolerant method's three-error allowance. It also retained only 12/24 in the fixed comparison and 0/24 when both junctions were affected. These rates reflect the chosen geometry and position distribution.

### Can a balanced input produce an apparent signal?

Each row combines the same number of matched A→G and T→C versions. Both complete-panel estimates are exactly zero. Differences below arise after selection.

| Placement | Strict retained | Strict, equal copies | Strict, pooled | Tolerant, both metrics |
| --- | ---: | ---: | ---: | ---: |
| Both directions near | 24/48 | 0 | 0 | 0 |
| A→G near, T→C far | 36/48 | −2.105 | −1.250 | 0 |
| T→C near, A→G far | 36/48 | +2.105 | +1.250 | 0 |

An asymmetry in placement can manufacture either sign. Reversing the direction alone at matched positions preserved recovery. The panel provides no evidence that human positions follow either asymmetric design. The symmetry test uses paired complementary strings. It does not model natural editing context.

### What prevented qualification

Each branch recovered all unchanged positives, rejected all 12 intact blocks and both groups of 12 intron-containing controls, abstained on all 12 tied parents and correctly handled the near and isolated controls. Two shared failures remain.

- **Duplicated DNA.** A single mismatch in one 23-letter flanking segment disabled the exact two-flank veto. Both branches accepted all 12 duplicated blocks as independent processed events. Compare competing genomic and transcript origins with uncertainty in both flanks. Require an unresolved category when context is insufficient.
- **Parent identity.** When a change made a copy identical to the competing parent, both branches assigned the wrong historical parent in all 12 examples. In that construction the string alone cannot distinguish the histories. Use independent evidence or abstain when more than one parent can plausibly explain the copy. A nearest match is insufficient.

The 12/12 failures are counterexamples, not error rates in human catalogs. These controls are excluded from the positive-only contrast tables. A future study must propagate false calls and abstentions into end-to-end uncertainty. No tuning followed these failures.

## Decision and publication relevance

**Pause the proposed human comparison.** The most promising publication would identify why two analyses select different sites within the same physical events, quantify how often origin or parent errors matter, and demonstrate a changed interpretation on those matched events. The arithmetic result rules out one simple explanation. The artificial results identify vulnerabilities in our own two components. Neither source was shown to use those components. The current evidence does not establish inherited RNA editing, misconduct or a publishable explanation of the gap.

Before further scaling, prioritize recoverable event and per-site manifests for both studies. If those remain unavailable, a GRCh38 and GENCODE 44 reconstruction would answer a different question. For that path first require independent truth, predeclared abstention rules and a clean qualification challenge for parent and origin. Retain shared cases for robustness. Keep the existing Vienna stop and all human outcomes masked. No sealed qualification or human test was run.
