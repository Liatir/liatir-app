# G3 study: K562 held-out genes against the published Replogle 2022 screen

Registered on 2026-12-11, before any prediction for this cohort was generated or scored. It applies the [G3 protocol](./VALIDATION.md#g3-evaluation-against-published-measurements) to the `replogle-k562@1` profile. Tahoe A549 follows as a separate study: its source is about 315 GB.

**Status:** prepared and dry-run locally. The cohort is frozen on the Pod and its manifest checksum is recorded below before any prediction starts. No result yet.

## Question

Does Liatir's CellGemma, used exactly as the product runs it, predict the measured mean expression change of knocked-down genes that CellGemma did not see better than the simple mean-shift baselines?

## Evaluation class and disclosures

This is a **published-data reanalysis** (class 3 of the protocol). It supports a bounded retrospective comparison, not an out-of-sample certification and not a reproduction of the paper's split.

- The 298 held-out targets are inferred by the public reconstruction from Google's released mean prior (Eq. M.6, tier `eqm6_partial`). Google has not confirmed them.
- The control cells and the training perturbations of this screen were in CellGemma's training data.
- The reconstruction's aggregate scores were read before registration: CellGemma 0.366 and train-only shift 0.222 Pearson Δ over 84 conditions. [Reconstruction](https://huggingface.co/ingenix/cellgemma-reproduction/tree/78083b1141a4c755b004719743bd5495bda8b6f6)
- The paper's K562 row (0.453 against 0.337, Table A.5) is a different experiment. It gives the model a train-only cell-line prior on decoder slot 2. The product uses Google's released global prior on slot 7 and the model card's prompt, without the reconstruction's `Cell name:` line. The paper-agreement tolerance therefore does not apply.
- The screen measures 8,563 genes. A dry run matched 7,629 of them to the 18,238 decoder genes; the full run records the final count. Unmatched decoder genes are zero in the inputs and the measurements, as in the reconstruction. Google's 100 example K562 controls express at least 11,500 decoder genes, so its training controls came from a fuller gene set. The product's inputs here are a coverage the model did not see in training, and a Liatir user of this public file would face the same.

## Pinned inputs

| Input | Identity |
|---|---|
| Measurements | Replogle et al. 2022, [figshare.plus 20029387 v1](https://doi.org/10.25452/figshare.plus.20029387.v1), `K562_essential_raw_singlecell_01.h5ad`, MD5 `4f1122ce1c7f13299a68df6459a266d3`, CC BY 4.0. It matches the profile's declared source. |
| Cohort preparation | `ingenix/cellgemma-reproduction` at `78083b1141a4c755b004719743bd5495bda8b6f6`, Apache-2.0. Its K562 builder is called unchanged. |
| Model and official files | `google/cellgemma-e4b` at `6212145e0131d3744171739ea5232afc6aaa7c76`, staged and checked by the G1 harness. |
| Product | The unmodified runner, adapter `1.1.0`, in its locked environment. |
| Preparation and scoring | `scripts/ai-validation/cellgemma-g3.py` in the locked `scripts/ai-validation/cellgemma-g3-env` environment. |

## Cohort

- Start from the 298 held-out targets. Keep a target with at least 9 cells (3 pseudobulks) and at least 200 genes changed against the pooled controls (`nd37_500 >= 200`), as the reconstruction does.
- Describe each target with Google's description file. Nine renamed symbols use the reconstruction's mapping, for example `MARS` to `MARS1`. Each excluded target is listed in the manifest with its reason.
- Pseudobulks pool 3 cells across all batches at depth 12,142 on the log1p scale. Control pseudobulks are split into two disjoint halves: half A gives the train-only shift; half B gives the inputs and the reference control mean. Each condition draws 16 control pseudobulks from half B. All seeds are the reconstruction's defaults.
- `prepare` reads every draw back through the product's own import and checks before any GPU time is spent.

## Prediction

The product runner runs once per condition in expression mode with run seed `0`. Each control's sub-seed derives from the seed, control and condition, as in the product. A generation reaching 8,192 tokens is used as Google's reference uses it ([decision](../../../decisions/cellgemma-token-limit-follows-reference.md)). Two runner processes share one A40. A rerun resumes and keeps a failed attempt as evidence.

## Metrics and decision rule

Each predictor's mean over a condition's 16 draws is compared with the measured mean. The predictors are CellGemma, the **global shift** (control plus Google's released prior, the product's own expected response), the **train-only shift** (control plus the reconstruction's cell-line prior from half A), and the unchanged control.

**Primary.** Pearson Δ on the measured genes: the correlation across genes between predicted and measured change from the reference control mean, averaged with equal weight over conditions. The comparison is CellGemma minus the stronger of the two shifts by mean. A benefit is supported only if every included condition has predictions and the lower end of the 95% percentile interval exceeds zero. The interval comes from 2,000 bootstrap resamples of conditions with seed `20261211`. One condition per target means the condition is the held-out unit. An undefined correlation counts as zero gain.

**Secondary, reported without a decision.**

- The same Pearson Δ on all 18,238 decoder genes, comparable to the reconstruction.
- Paired Pearson Δ.
- Mean absolute error and signed bias.
- Top-20 differential-gene R² on the reconstruction's Wilcoxon top 20.
- Sign agreement on the 100 largest measured changes.
- Signed precision at 20 and 50 of the generated lists against observed residuals beyond the global shift, with the random expectation K/N.
- The split-half experimental ceiling.
- Tokens at the limit, discarded tokens and repeated genes.

**Not computed.** The reconstruction saves no per-gene tests, so Spearman correlation on significant genes is not computed. Dose and batch strata do not apply: the screen has one dose, and batches are pooled as in the reconstruction.

## Cost and stop rule

Measured on the G1 A40, a K562 generation takes 95–170 s at 1,400–3,000 tokens and 440 s at the 8,192-token limit. With 84 conditions × 16 draws, about 1,344 generations take 25–55 hours on one A40 running two processes. On the community A40, at USD 0.35 per hour on 2026-12-11, that is USD 9–19. After the first two conditions, the measured time per condition gives the projection, which is reported to the owner. The Pod is stopped if the projection exceeds the approved budget.

## Freeze

Manifest SHA-256: *recorded here after `prepare` runs on the Pod and before `predict` starts.*

## Commands

```bash
python cellgemma-g3.py prepare --reconstruction RECON --reference CACHE --screen SCREEN --out PREPARED
python cellgemma-g3.py predict --prepared PREPARED --cache CACHE --out PREDICTIONS --workers 2   # product environment
python cellgemma-g3.py score --prepared PREPARED --predictions PREDICTIONS --report REPORT.json
```
