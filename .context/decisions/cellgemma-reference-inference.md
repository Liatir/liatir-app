# CellGemma uses a reference-matched, two-mode AI Tool

Decided for integration planning on 2026-12-02. Implementation and release require the gates in the [CellGemma plan](../state/roadmap/cellgemma/PLAN.md).

Use one AI Model, CellGemma E4B, and one AI Tool, Cellular Perturbation Prediction. Its first mode returns ordered, signed changes relative to the dataset's expected response. Its second mode uses the same generation plus an official, dataset-matched expression decoder to estimate numerical expression and change from the original control. Both modes require a compatible population reference. Record the selected mode in pipeline configuration and Results.

Start with the two contexts for which Google supplies example controls, Tahoe A549 and K562. Admit other contexts individually after proving their preparation and reference alignment. Multiple tools would duplicate the preparation and generation contract. Offering numerical estimates from a nearby assay would give values on an unverified scale. A generic qualitative fallback would also change the scientific question when the population reference is missing. Require an explicit selection and explain a compatibility failure before running.

Package official model assets in one isolated Scrollcase Linux x86_64 CUDA box for native Linux and the Windows app through WSL2. Use BF16 for the backbone and preserve the reference decoder's float32 arithmetic. Establish precision, memory use and reproducibility with the validation protocol. Published estimates guide planning. Actual device capability and available resources determine execution. Quantization would need a separate comparison against this reference.

The [evidence ledger](../state/roadmap/cellgemma/SOURCES.md) identifies precisely which Google release, reference implementation and on-disk assets support this decision.
