# CellGemma Phase 2 implementation

Local candidate work, 2026-12-02. The [validation results](./VALIDATION_RESULTS.md) record measured scope. The [release checklist](./RELEASE_CHECKLIST.md) is the authoritative publication decision.

## Implemented

- One Linux x86_64 CUDA 12.9 Scrollcase definition and Pixi lock. The scroll pins sixteen Google files by immutable revision, byte size and SHA-256. It includes the isolated runner, only the Tahoe A549 and Replogle K562 decoders, and generated dependency license inventories. Both native and Windows/WSL2 hosts consume the same payload.
- One candidate AI Model and Cellular Perturbation Prediction in the candidate build. The direct form and pipeline use the shared core definition, input parser, job launcher and result verifier. The direct path delegates durable completion to the existing execution and Jobs stores. The pipeline checks conditional output availability in output pickers and before run, including imported references. The artifact records carry SHA-256, source lineage and distinct ranked and numerical profiles.
- The runner reads explicit control populations from prepared AnnData or the official sample file. It checks full gene membership, order, matrix location, study revision, context, input digests and the normalized scale. Qualitative and quantitative modes share generation. The quantitative path loads the exact dataset-specific FP32 decoder. GPU selection checks native BF16 support and the capacity to hold the weights. Transformers loads from local files, and the runner blocks outgoing IP socket connections.
- Exports comprise ordered gene ranks, full reference-universe numerical expression when selected, a summary and a raw generation trace. Results display bounded signed previews and a numerical comparison chart. The summary records seed, effective sampling, model/reference assets, precision, hardware, runtime and output identities.

## Changes to the Phase 1 baseline

- The direct form accepts the same study JSON as pipelines. An official example can supply its published condition and provenance from the pinned Google card when a study record is omitted. Prepared AnnData requires a record. This keeps the default example usable without a separate file and preserves a deterministic input for the pipeline.
- Results show a bounded ranked preview and the first control's comparison chart. The complete gene table is available as a file. An interactive full-table gene search remains open.
- The import path handles preprocessed controls. The original balancing, grouping and filtering of raw counts still need an independent fixture to qualify raw-file support. The candidate emits an explicit error for raw counts. The reference gene-order and log1p compatibility gates are in effect.
- The production catalog accepts only components with an approved legal record and validated release wiring. CellGemma stays in the explicit build-candidate registry and its Scrollcase authoring directory pending scientific, hardware and packaging evidence and review. The dependency inventory establishes declared licenses, with release rights still under review.
- The reference card has a three-space indentation error on the decoder's opening docstring line. The validation harness corrects that single line after checking the card's exact SHA-256. The executable reference body is preserved.
- The December 11 validation follow-up added registered case selection, atomic report checkpoints and retained traces for truncated cases. It compares both expression and change arrays for completed cases. The harness releases the official reference model before starting the next candidate process. Both changes have focused offline regression coverage and were exercised in the [native Linux follow-up](./VALIDATION_RESULTS.md).
- Adapter `1.1.0`, 2026-12-11, uses a generation that reaches the 8,192-token limit as Google's reference does ([decision](../../../decisions/cellgemma-token-limit-follows-reference.md)). The summary counts such controls in `controlsAtTokenLimit`, the log names them and Results add a plain note. The harness compares them like completed cases and checks the summary count.

Use the [handoff](./HANDOFF.md) for reproduction and the remaining work.
