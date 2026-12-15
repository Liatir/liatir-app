# CellGemma integration plan

Phase 1 and Phase 2, 2026-12-02. The research used Liatir checkout `247cf330b51c964f716dbd887434ce244e3398eb`. This specification concerns local computational analysis of published human transcriptomic studies for research.

## Phase 2 execution

The owner authorized local implementation and validation on 2026-12-02. Phase 3 owns the independent release review. Use the existing G0–G5 criteria below. Record the completed implementation, exact test outcomes and release gates in this directory.

- [x] Recover Phase 1 and inspect the current checkout and both host views.
- [x] Pin and install the candidate Scrollcase environment and verify official asset wiring.
- [x] Implement the native runner, candidate AI Model, direct form, artifacts and pipeline execution.
- [x] Verify preparation and reconstruction against official assets. Record the engineering suite outcomes and remaining desktop gates.
- [x] Record all scientific, hardware and licensing gates that remain open.

Both Windows and WSL2 reported the same RTX 4060 Ti with 8,188 MiB. Keep the candidate invisible to ordinary product builds. Full-resident BF16 inference and scientific trials require a larger GPU. Implement and verify the independent preparation, format, provenance and lifecycle paths locally.

The [implementation](./IMPLEMENTATION.md), [measured results](./VALIDATION_RESULTS.md) and [release checklist](./RELEASE_CHECKLIST.md) record the Phase 2 candidate and its open gates.

### Linux validation on Runpod

2026-12-09. The owner reports a Runpod connection and wants to continue CellGemma. Use the existing locked Linux environment and the same G1 criteria. Read back the exact GPU host identity and cost before a paid run. The test packet contains the candidate runner, inventory, environment lock and reference harness. The remote cache stages only the official upstream assets. Copy the report and its logs back before releasing the rented GPU. This checkpoint covers Linux model validation. Windows/WSL2, experimental measurements and publication retain their separate gates.

The five-file test packet was checked against its source bytes. The staging path passed local checks for valid downloads, cache reuse, excess bytes and invalid checksums. The four existing reference inputs and CPU decoder outputs matched again. Repository verification passed all seven suites in report `2026-12-09T22-50-10-498Z` and the internal documentation built.

2026-12-11. The owner authorized one Secure Cloud RTX 4090 for at most four hours and approximately USD 3.60. The Runpod Linux host installed the lock and staged every pinned Google artifact. The first G1 case reproduced the same 8,192-token incomplete output in the candidate and the official reference. The candidate rejected it. The paired traces were copied back and Runpod confirmed the Pod stopped. The estimated charge was USD 0.53. Use [the measured results](./VALIDATION_RESULTS.md) for the remaining blockers and preserve the registered acceptance criteria.

2026-12-11 follow-up. The owner authorized a two-case Linux check. The first registered unmeasured case for each profile was selected before inspecting further output. The cases are Tahoe A549 `95_006_105-lib_1873` at seed `17` and Replogle K562 `GGGACCTGTCATGGCC-1` at seed `0`. Keep the original seed `0` Tahoe failure in the evidence. Update the harness to checkpoint each comparison and continue after matched truncation or a numerical mismatch. For each case run the candidate twice in fresh processes and the pinned Google reference once. An exhausted prediction remains a failed case even when all tokens match. The gate and published-data comparisons keep their original criteria.

Use the existing Secure Cloud RTX 4090 if an identical allocation is available. The read-back rate was USD 0.89 per GPU hour. Bound this follow-up to 75 minutes of billed host time, approximately USD 1.13 including temporary storage. Save all traces and stop compute before interpreting the result. If the limit also interrupts the Google reference for a selected case, preserve a reproducible report for upstream review.

The old host lacked capacity and remained stopped. The equivalent `EU-RO-1` Pod ran the follow-up and was stopped in 23 minutes and 31 seconds at an estimated USD 0.35. Tahoe seed `17` reproduced the incomplete upstream result. K562 seed `0` passed after fixing reference-model memory release in the harness. Preserve those outcomes and the host-dependent prompt tie-order observations. The [draft upstream report](./UPSTREAM_REPORT.md) records the Tahoe reproduction. The release gate stays blocked. Review the [measured evidence](./VALIDATION_RESULTS.md) before further rentals.

2026-12-11, afternoon. The owner decided that a generation reaching the token limit is used as Google's card uses it, which supersedes the failure rule above ([decision](../../../decisions/cellgemma-token-limit-follows-reference.md)). The runner records it as `controlsAtTokenLimit` and the harness compares such cases like any other. The owner authorized running the remaining G1 work on Runpod for a few dollars. No RTX 4090 was free, so all twelve registered cases ran on one Secure Cloud A40 in `EU-SE-1` at USD 0.59 per hour. G1 parity compares Liatir with the reference on the same host, so the different GPU does not change the criterion. All twelve cases passed, seven of them at the token limit, and the Pod was stopped at an estimated USD 2.01. Linux parity is complete. The Windows/WSL2 comparison, the experimental comparison (G3) and the other release gates remain open.

## Outcome

An investigator selects a published control profile and experimental condition, runs **Cellular Perturbation Prediction** with the installed **CellGemma E4B** AI Model, and can trace each predicted gene back to the control, reference population and exact model release. The direct screen and a saved pipeline produce the same files. A signed Scrollcase Runtime Box supplies the software and assets for Linux x86_64 and for the Windows desktop through WSL2. NVIDIA CUDA runs the model at Google's reference BF16 precision. BF16 is the 16-bit number format Google uses for the large model.

Start with two published reference contexts, Tahoe A549 and Replogle K562. These are the only contexts with control vectors in the verified upstream sample. Support both built-in samples and compatible files from a published study through independently gated input paths. Add each further context only with its reference inputs and validation evidence. The two output modes, **Ranked gene changes** and **Predicted expression**, share one generation step. The [architecture](./ARCHITECTURE.md) defines their meaning and the [decision record](../../../decisions/cellgemma-reference-inference.md) gives the rationale.

## Delivery order

| Phase | Dependencies | Tasks and exit evidence |
|---|---|---|
| 1. Research and design | Official release and current Liatir architecture | Reviewed the card, report, executable reference source, artifact inventory, example controls, public data records and local integration paths. Defined gates before implementation. See [sources and blockers](./SOURCES.md) and [validation](./VALIDATION.md). |
| 2. Establish references | Phase 1 and implementation authorization | Freeze a rights-reviewed asset manifest and two reference profiles. Lock a candidate environment, establish reference preprocessing fixtures, obtain a suitable NVIDIA machine and generate BF16 reference outputs there. Record exact benchmark evidence availability separately. |
| 3. Prove a development box | Phase 2 manifest and runtime lock | Build one local development-signed Linux CUDA box. Run independent parity, offline and resource tests. Prove the same archive with the native Linux and Windows/WSL2 consumers. Record the measured target identifier, driver requirements and space estimates. |
| 4. Integrate the candidate | Reference fixtures, core schema and usable development box | Add candidate metadata, one AI Tool, input preparation, mode-aware pipeline ports, direct run handling and shared finalization. Use integration fixtures during development. Expose candidate only in the candidate test app until release gates pass. |
| 5. Qualify science and product | Comparable measurements and phases 3–4 | Pass the [acceptance gates](./VALIDATION.md) for each offered context, input path, mode and host. Write English AI Model and AI Tool usage pages, record limitations, and run regression tests and the real desktop lifecycle. |
| 6. Release decision | Evidence and rights approvals for the specific candidate | Submit evidence for owner review. A separately authorized release would use the existing signed distribution process. Product catalog exposure follows verified channel promotion and lifecycle evidence. |

## Implementation ledger

- [x] Pin official model and notebook revisions. Inspect checkpoint headers, sample contents, decoder configuration, target conventions, research restrictions and current machine capacity.
- [x] Locate the direct, pipeline, Jobs, Results, scientific artifact and Scrollcase ownership boundaries. Specify one reusable integration path.
- [ ] G0. Clear redistribution rights for each packaged asset and dependency, lock the environment, prove device support and reserve an appropriately sized test host. Identify which published split memberships and priors are verifiable.
- [ ] G1. Produce independent fixtures and verify input, prompt, token, parser and decoder parity. Save the reference environment, checksums and tolerances with the results.
- [ ] G2. Validate semantics, negative cases and reproducibility on both hosts for every proposed profile and input path. Freeze the scientific evaluation protocol before inspecting test scores.
- [ ] G3. Run the experimental evaluation. Record matched controls, baselines, coverage and uncertainty. Record the exact status of each paper comparison.
- [ ] G4. Exercise resources, installation, cancellation, offline use, concurrent runs, pipelines and Results through the desktop app. Save measurements for each host.
- [ ] G5. Close repository regression gates, legal review and documentation. Record evidence and the decision about which contexts can ship.

## Readiness and checkpoint rules

The design is ready for an authorized development spike. The available Windows GPU reports 8,188 MiB and the released BF16 tensors alone occupy 15.46 GB. Full-model parity needs a different GPU. Exact IDs and prior lineage for the first two paper test sets also remain unresolved. These dependencies block different claims. An independently specified reanalysis can establish behavior on published data while exact paper reproduction remains open.

The [implementation handoff](./HANDOFF.md) gives the first tasks and code entry points. At each gate, add the commit, model revision, target, fixture hashes and pass/fail evidence here. A failed gate leaves its scope in candidate status. Run-specific raw matrices and weights belong in the established artifact store. Keep compact, reviewable evidence in repository context.

### Phase 1 review evidence

The 16 proposed upstream files, including separate copies of the two decoder configs, matched the pinned metadata or computed file hashes and sizes. The model weights were inspected by header range reads. The combined asset size is 15,599,096,459 bytes. Cross-checked the example control IDs, gene-order digests, coverage of the official priors and published expression scales. The full model download, numerical parity, experimental evaluation and hardware measurements remain implementation gates.

All seven suites in `npm run test:verify` passed (report `2026-12-02T16-08-34-497Z`). The internal documentation site built successfully and Syngraphe reported zero errors and zero warnings. These checks cover the repository and this specification.
