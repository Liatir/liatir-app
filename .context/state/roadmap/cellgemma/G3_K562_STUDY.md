# G3 study: K562 held-out genes against the published Replogle 2022 screen

Registered on 2026-12-11, before any prediction for this cohort was generated or scored. It applies the [G3 protocol](./VALIDATION.md#g3-evaluation-against-published-measurements) to the `replogle-k562@1` profile. Tahoe A549 follows as a separate study: its source is about 315 GB.

**Status, 2026-12-16.** Paused for credit with all study Pods stopped. The saved 487 draws include 20 completed A40 conditions, 7 completed H100 conditions and 55 more H100 draws. The [handoff](./SESSION_HANDOFF.md#resume-here) identifies the recovery files. The [hardware amendment](#hardware-amendment-2026-12-16) divides work between A40 and H100. Both timing cases were retained. The first prediction started at 20:02:58 UTC, after the manifest checksum was recorded here at 20:02:49 UTC. The [measurement record](../../../../runtime-boxes/measurements/cellgemma-g3-k562-linux-cuda-2026-12-15.json) pins the sources, the study at freeze time and the ordered targets. See the [partial results](./VALIDATION_RESULTS.md#k562-cost-check-2026-12-15).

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

On 2026-12-15 the Community A40 was unavailable. The owner approved one Secure A40 at USD 0.59 per hour with a USD 22 total limit. The Pod in `CA-MTL-1` has 85 GB of temporary storage, about USD 0.012 per hour at [Runpod's storage rate](https://docs.runpod.io/pods/pricing). It began at 19:52:11 UTC with an initial automatic stop at 23:52 UTC. No persistent disk was attached.

Run the first two registered conditions concurrently and pause. Use their total process time divided by two for the wall time of each remaining pair, plus the time already billed and an allowance for retrieval. Save the frozen files and pilot outputs locally before stopping. Resume only if the projection fits the approved budget. The registered comparison requires the entire cohort.

The two processes took 3,436.9 and 3,420.1 seconds. At 3,428.5 seconds per pair, the remaining 81 conditions take an estimated 41 slots or 39.05 hours. Adding the first 4,084.635 seconds and ten minutes for retrieval gave 40.35 hours and USD 24.28 in total. This exceeded USD 22. The pilot stopped after two conditions. Runpod confirmed the Pod stopped at 21:00:41 UTC.

The owner then authorized completing the study at the same USD 0.59 hourly GPU rate beyond the original USD 22 limit, with any credit top-up handled by the owner. This changes funding only. On 2026-12-15 at 22:26:06 UTC, the same product runner resumed on A40 Pod `i7q6uqq32kxsjf` with the original frozen files. Both pilot conditions were logged as kept. All 83 conditions remain in the comparison.

## Hardware amendment, 2026-12-16

The owner authorized one H100 for up to 15 minutes and, on a successful check, four H100s together at USD 4.39 per GPU hour. The owner handles credit. Keep all completed cases. This amendment follows the two A40 pilot scores and precedes any H100 study predictions. The original freeze, selection, seeds, model, scoring and decision rule are unchanged. Only the execution hardware and concurrency change.

The first engineering check reused two short A40 inputs (ARGLU1/00 and ATP1A1/03) with exactly the original identifiers and seeds. Subsetting the control file for this check changed its checksum only in the temporary records. On one H100 the first matched the official generator exactly. Repeats reproduced both tables on that host. Replaying A40 output through the H100 decoder gave maximum absolute differences below 5e-7. Independent sampling differed from A40 from zero-based token indices 5 and 3. Five and seven of the first twenty signed entries matched, respectively. See the [cross-host validation protocol](./VALIDATION.md). This check does not qualify every profile on H100. An additional check with ARGLU1/02 reached 8,192 tokens on A40 and stopped normally at 662 on H100. Both H100 runs matched each other and the official H100 generation. Exclude all timing runs from scoring.

Allocate the first 20 conditions in the original order to A40, including GNL2 and GPN1 already in progress. Allocate the last 63 in order to four H100s, two product processes per GPU. The two-process test reached 41.4 generated tokens per second on one H100, compared with 44.2 for four processes. Using two retains the registered per-card concurrency and halves the number of predictions exposed to interruption. Allocation SHA-256 is `193d7a2fb1c127cb129fc3a62bccdf48418f128b3ce4a1fce47e7daaf0c94326`. The boundary is determined by the work already started. Do not select or replace a target based on its prediction. Preserve all sixteen draws of each condition on one hardware family. Keep each completed generation off the rental machine. Check the original manifest and receipts on resumption.

In addition to the registered complete-cohort comparison, report its breakdown by GPU family. Since hardware follows condition order, differences between groups cannot isolate a hardware effect. Disclose the mixed hardware and the observed sampling divergence. No completed A40 predictions will be replaced by trial outputs.

## Freeze

Manifest SHA-256: `f518ab2279c8dab5f2a14dc4ed2f109c120ccfe8029e7145a8edc016d9a84b02`

The Pod finished preparation at 2026-12-15 20:01:56 UTC. The downloaded copy matched all 90 file hashes before prediction. The Pod confirmed the same manifest and no prediction directory at 20:02:36 UTC. The condition table SHA-256 is `a8129018f789a15b70394f4890583c73f364aef715546bf34a2665c0e026ec60`.

The pinned builder included 83 of 298 targets on this file. Of the 215 excluded targets, 34 were absent and 181 failed the threshold of 200 changed genes. The study keeps all 83 conditions and 16 draws each (1,328 predictions). The published reconstruction's 84 conditions were a planning estimate. There are 7,631 matched genes out of 18,238. The first two registered targets in order are `ARGLU1` and `ATP1A1`.

## Commands

```bash
python cellgemma-g3.py prepare --reconstruction RECON --reference CACHE --screen SCREEN --out PREPARED
python cellgemma-g3.py predict --prepared PREPARED --cache CACHE --out PREDICTIONS --workers 2   # product environment
python cellgemma-g3.py score --prepared PREPARED --predictions PREDICTIONS --report REPORT.json
```
