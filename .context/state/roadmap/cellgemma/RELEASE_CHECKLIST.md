# CellGemma release checklist

**Release blocked.** Phase 3 owns the independent decision. The model remains a build candidate.

| Gate | State | Evidence still needed |
|---|---|---|
| G0. Inputs, assets, runtime and rights | Partial | The locked Linux CUDA environment installed on the Runpod RTX 4090, and all pinned model assets passed full size and SHA-256 verification. Clear the model helper-data rights, CUDA redistribution terms and final notices. Qualify an eligible Windows/WSL2 host. |
| G1. Upstream parity | Partial | All twelve registered cases passed on native Linux on 2026-12-11: identical tokens, repeated identical tables and decoder agreement within `1e-5`, with the token-limit rule that follows Google's card. The Windows/WSL2 GPU comparison remains open. See [validation results](./VALIDATION_RESULTS.md). |
| G2. Input semantics and reproducibility | Partial | Prepared AnnData checks ran using official control values. Same-host prompt agreement holds. The Source list has host-dependent tie ordering. Add independent published preparation fixtures and qualify cross-host behavior. Raw-file support remains unavailable. |
| G3. Experimental outcomes | Partial | The [K562 study](./G3_K562_STUDY.md) is paused for credit with 27 complete conditions and 55 additional draws saved. The primary comparison requires all 83. Tahoe A549 still needs its own study. Exact paper reproduction additionally depends on the authors' split membership and prior construction. |
| G4. Desktop lifecycle | Partial | The Windows app rejects the incompatible saved output binding. Sign a development archive and verify clean installation, offline execution, sharing between modes, recovery, cancellation and actual pipeline output on both hosts. Measure memory, disk and latency. |
| G5. Regression and release sign-off | Partial | All seven software verification suites passed on 2026-12-15 with a working `python3` and Git for Windows utilities on the test process's search path. Both documentation builds passed in the previous checkpoint. The full desktop run had nine failures. Restore its missing Native Tools bundle and resolve or independently attribute the remaining desktop failures. Review the full candidate evidence and legal record before production catalog changes or signing. |
