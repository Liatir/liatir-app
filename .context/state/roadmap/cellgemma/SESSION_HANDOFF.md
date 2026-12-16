# CellGemma session handoff

Open the same local `liatir-stack` checkout on `main`. On 2026-12-16 the owner authorized pushing the current CellGemma study work to `main`. The raw predictions and recovery bundle remain in the ignored local evidence directory. Keep that copy for resumption. The [release checklist](./RELEASE_CHECKLIST.md) still applies. Read `AGENTS.md` and the repository context before changing the candidate. Start with the [plan](./PLAN.md), [measured results](./VALIDATION_RESULTS.md) and [implementation handoff](./HANDOFF.md).

## Status

The research-only CellGemma integration runs in Liatir as a local build candidate. Liatir and Google's reference code load the same released `google/cellgemma-e4b` model at revision `6212145e0131d3744171739ea5232afc6aaa7c76`.

On 2026-12-11 the owner decided that a gene list reaching the 8,192-token limit is used as Google's reference uses it, not rejected ([decision](../../../decisions/cellgemma-token-limit-follows-reference.md)). Adapter `1.1.0` records such controls in the summary and Results.

All twelve registered G1 cases then passed on native Linux, on a Runpod A40: identical tokens and text, identical repeated tables, and decoder differences of at most `9.54e-7`. Seven of the twelve reached the limit. Linux parity is complete. [Validation results](./VALIDATION_RESULTS.md)

The [K562 study](./G3_K562_STUDY.md) first resumed at 22:26:06 UTC on 2026-12-15. The first two results were kept and the remaining 81 conditions started on Pod `i7q6uqq32kxsjf` in `CA-MTL-1`. The [measurement record](../../../../runtime-boxes/measurements/cellgemma-g3-k562-linux-cuda-2026-12-15.json) pins all twelve source files, the frozen study, the ordered targets, the pilot results and the three archives used for resuming.

### What the G3 study already has, as of 2026-12-15

- `scripts/ai-validation/cellgemma-g3.py`: `prepare`, `predict` and `score`. It calls the pinned reconstruction's own K562 builder and the unmodified product runner, and freezes every prepared file's checksum in `manifest.json`.
- `scripts/ai-validation/tests/test_cellgemma_g3.py`: six offline tests. On 2026-12-15 two regressions reproduced a failed prediction returning success and a positive gain when the model correlation was undefined. All six tests passed in the local study environment after both fixes. The registered decision rule and product runner are unchanged.
- `scripts/ai-validation/cellgemma-g3-env/`: the locked CPU environment for `prepare` and `score`, verified with `pixi install --locked`. `predict` uses the product's own locked environment.
- `scripts/ai-validation/cellgemma-g3-pod/`: `prepare.sh` and `predict.sh`. The latter requires a manifest digest and an explicit `pilot` or `resume` phase. Each phase has its own logs.
- A local dry run of `prepare` on a 128-target subset of the screen: 2 conditions built, every control draw read back through the product's own import and checks.

On 2026-12-15 the owner approved USD 0.59 per hour for one A40 and a USD 22 total limit. Pod `9lvhuhnwb9fukn` started at 19:52:11 UTC in `CA-MTL-1`. It completed both conditions in 57 minutes 18 seconds. The estimated full cost was USD 24.28. Runpod confirmed `EXITED` with no persistent disk at 21:00:41 UTC. The estimated charge was USD 0.69. The Community A40 at USD 0.35 per hour had no stock at the cost check. At that rate the remaining work would cost about USD 14.25 including temporary storage, a fresh setup and retrieval, assuming the same speed.

## Resume here

**Paused for credit, 2026-12-16. All study Pods are stopped.** Runpod showed USD 0.61 after stopping. The owner handles top-ups and has authorized the same four H100s at USD 17.56 per hour plus temporary storage. The owner requested event-driven waits only. No recurring balance checks or background rentals are scheduled. Check balance and active rentals once when resuming.

The [measurement record](../../../../runtime-boxes/measurements/cellgemma-g3-k562-linux-cuda-2026-12-15.json) gives the local evidence root in `localEvidence.root`. Keep that directory on the owner's PC. The registered comparison needs **841 more predictions across 56 targets**. Of 1,328 draws, 487 are saved. The local scorer's input checks passed for all 27 completed conditions (432 draws). No final effect or benefit assessment is available.

- Runpod confirmed A40 `i7q6uqq32kxsjf` exited with no mounts. All 20 finished targets are verified in `resume/g3/predictions`. The dispatcher was suspended to prevent new launches while the last two children finished. The parent log lacks GNL2 and GPN1. Both runner receipts and all 32 draw files match. The local drain log and `resume/verified.a40` document completion.
- The [hardware amendment](./G3_K562_STUDY.md#hardware-amendment-2026-12-16) allocates the last 63 targets to four H100s. Pod `d3z1khs3noxvf1` in US-MO-1 started at 16:08:27 UTC. The inference job started at 16:11:23 UTC after the checksum gates and eight tests passed. At 17:12:08 UTC the job was suspended to copy all files. The archive and local copies were verified before shutdown. Runpod confirmed EXITED with no active runtime or mounts. The timing Pod was also stopped.
- The first four-H100 run has 7 complete targets under `h100-4/g3/predictions` and 55 more completed draws from 7 interrupted targets. NOL11 was started but had no completed draw. In-progress tokens were never returned by the model and must be generated again. The event listeners were stopped after verification. The complete remote snapshot is `h100-4/cut1/archive.tgz` and the per-draw SHA-256 index is `h100-4/cut1/checkpoint.json`. All 167 saved H100 traces matched the snapshot. Timing files under `h100-test` never enter the score.

### Next H100 run

1. Verify the SHA-256 of `h100-next/batch.tar` against `checkpoint.nextArchiveSha256`. This is the recovery bundle. The older batch would repeat work. A local dry run assigned 56 distinct pending targets to eight workers on four devices, reusing 55 draws and leaving 841 calls to generate. Run-specific scripts are in the local evidence directory. Keep the original working copy.
2. Use four Secure NVIDIA H100 80GB HBM3 GPUs together, CUDA driver support for 12.9 or later, the same Runpod image, at least 96 GB of host RAM per card and 70 GB temporary disk. Set an automatic stop, verify all fields and host identity and use fresh session-only SSH credentials. Install under the root user's home. Create an empty `cg` folder, extract the batch there, then extract `sources.tgz` there and create `evidence`. Run `bash bootstrap.sh` from `cg`, saving its combined output in `/root/restore.log`. Check the tests, hashes, host and `evidence/inputs-checked.log` before launch.
3. For the seven interrupted targets only, `resume-prefix.py` wraps model generation in a separate process to replay the recorded token IDs for each exact matching input. The original runner still decodes, ranks, reconstructs and writes every result. All new draws use the original generator. The wrapper checks the ordered control IDs, seeds, prompts, token IDs, checksums and the available bytes of both original tables. Record that these cases used cached prefixes. On WSL2 all 55 saved inputs agreed in value at every rank but tied genes were ordered differently. Do not waive the exact input checks on the rented host. Local tests rejected changed IDs, seeds and a corrupt trace. The GPU replay is still untested. Verify the first recovered case and investigate any mismatch.
4. Launch `nohup bash work.sh < /dev/null >evidence/work.log 2>&1 &` from `cg` and check its PID against `evidence/resume.pid`. Confirm two runners per device. On the local PC start the two scripts from the evidence root with hidden windows and separate logs. Both take the session key directory, SSH host, port, verified remote hostname and remote work.sh PID in that order. Run `watch-draws.py` with the extra last argument `h100-next` and `collect-next.py` without it. Use filesystem events, process exit signals and a single credit deadline. A new interruption requires saving the next snapshot and reconciling all completed traces before another launch.
5. On completion verify the receipt marker and archive the evidence before stopping the rental. Combine distinct verified folders from `resume`, `h100-4` and `h100-next` for scoring. Preserve the allocation and report the two hardware groups separately alongside the registered overall comparison.

### Remaining study and release work

1. Complete all 83 conditions, score locally and update [measured results](./VALIDATION_RESULTS.md) and the measurement record. Tahoe A549 follows as its own study. [Validation protocol](./VALIDATION.md) and [sources](./SOURCES.md)
2. Qualify a Windows/WSL2 host with enough GPU memory for the same twelve cases, then the signed desktop lifecycle (G4).
3. Keep the candidate in development. Release also needs rights review and the Phase 3 decision. [Release checklist](./RELEASE_CHECKLIST.md)
4. Optional: the [draft for Google](./UPSTREAM_REPORT.md) asks how often their evaluation reached the limit. Get the owner's authorization before posting.

## Original A40 restore procedure

The measurement record's `localEvidence.root` locates the ignored files on the owner's machine. Keep that folder. The stopped Pod had temporary storage only. Verify the three archive hashes against `harness.bundleSha256`, `freeze.archiveSha256` and `pilot.archiveSha256` before using them. The same record indexes the study copy at freeze time and both partial score files.

On a fresh A40, set an automatic stop within the remaining budget and copy the three archives to the root user's home. Use the same image and locked product environment. From that home directory, extract `sources.tgz` into `cg`, only `g3/prepared` from `freeze.tar.gz` and only `g3/predictions` from `pilot.tar.gz`. Verify `sha256sum -c sha256sums` in `cg` and compare the manifest with the [recorded digest](./G3_K562_STUDY.md#freeze). Preserve the pilot's two output directories and prediction log. A fresh extraction in WSL2 kept both conditions in a two-case prediction check without loading the model and gave byte-identical score files.

Use the Pixi 0.77.0 installation, product environment, offline tests and `--stage-full` steps from `prepare.sh` with an empty evidence directory. Skip the screen download, reconstruction and cohort preparation. Check the staged model and available device memory, then run `bash scripts/ai-validation/cellgemma-g3-pod/predict.sh <recorded-digest> resume` from `cg`. Checkpoint completed outputs off the rented machine during the run. The two existing cases must be reported as `kept`. The local scorer needs the saved prepared directory and all predictions.

## Runpod

The three earlier CellGemma Pods are stopped. They are `qp20nyfmml7doc` and `d13tgnxssbrt3b` (RTX 4090) and `8q4vid1irx9qfp` (A40, the twelve-case run). Their estimated charges were USD 0.53, 0.35 and 2.01.

The twelve-case run used direct SSH with a session key, the six repository files pinned in the [measurement record](../../../../runtime-boxes/measurements/cellgemma-reference-linux-cuda-g1-2026-12-11.json) plus a run script, and the harness unchanged from the repository. The full harness command is in the [implementation handoff](./HANDOFF.md). On 2026-12-11 a community A40 cost USD 0.35 an hour and a secure one USD 0.59; the G3 study's own estimate is 25–55 hours on one A40 running two product processes.

## The owner's machine

WSL2 holds about 5 GB under `~/cellgemma-g3` from building the study, including the dry-run subset, pinned reconstruction and small official files. Keep the locked study environment under `~/cellgemma-g3/env` for local scoring. The 10.7 GB figshare file was checked on the Pod. Only the frozen prepared inputs are needed for the remaining predictions.
