# CellGemma session handoff

Open the same local `liatir-stack` checkout on `main`. The CellGemma candidate and its evidence are in the working tree and must stay uncommitted until the release is ready. Read `AGENTS.md` and the repository context before changing the candidate. Start with the [plan](./PLAN.md), [measured results](./VALIDATION_RESULTS.md) and [implementation handoff](./HANDOFF.md).

## Status

The research-only CellGemma integration runs in Liatir as a local build candidate. Liatir and Google's reference code load the same released `google/cellgemma-e4b` model at revision `6212145e0131d3744171739ea5232afc6aaa7c76`.

On 2026-12-11 the owner decided that a gene list reaching the 8,192-token limit is used as Google's reference uses it, not rejected ([decision](../../../decisions/cellgemma-token-limit-follows-reference.md)). Adapter `1.1.0` records such controls in the summary and Results.

All twelve registered G1 cases then passed on native Linux, on a Runpod A40: identical tokens and text, identical repeated tables, and decoder differences of at most `9.54e-7`. Seven of the twelve reached the limit. Linux parity is complete. [Validation results](./VALIDATION_RESULTS.md)

## Resume here

1. Run the registered K562 comparison with published measurements once the owner approves its cost ([study](./G3_K562_STUDY.md)). On an A40 Pod, `prepare.sh` builds and freezes the cohort; record the manifest checksum in the study, then `predict.sh` runs the product. Score locally with `cellgemma-g3.py score`. The authors' exact split and prior lineage remain unresolved, so this is a published-data reanalysis. Tahoe A549 follows as its own study. [Validation protocol](./VALIDATION.md) · [Sources](./SOURCES.md)
2. Qualify a Windows/WSL2 host with enough GPU memory for the same twelve cases, then the signed desktop lifecycle (G4).
3. Keep the candidate in development. Release also needs rights review and the Phase 3 decision. [Release checklist](./RELEASE_CHECKLIST.md)
4. Optional: the [draft for Google](./UPSTREAM_REPORT.md) asks how often their evaluation reached the limit. Get the owner's authorization before posting.

## Runpod

Three CellGemma Pods exist, all stopped: `qp20nyfmml7doc` and `d13tgnxssbrt3b` (RTX 4090) and `8q4vid1irx9qfp` (A40, the twelve-case run). Their estimated charges were USD 0.53, 0.35 and 2.01. Before any further paid run, read the live price and availability, state the plan and price, and wait for the owner's go. Save the evidence before stopping the Pod, then read it back to confirm it stopped.

The twelve-case run used direct SSH with a session key, the six repository files pinned in the [measurement record](../../../../runtime-boxes/measurements/cellgemma-reference-linux-cuda-g1-2026-12-11.json) plus a run script, and the harness unchanged from the repository. The full harness command is in the [implementation handoff](./HANDOFF.md).
