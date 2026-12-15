# CellGemma keeps a gene list that reaches the token limit, as Google's reference does

Decided by the owner on 2026-12-11. It replaces the earlier rule, written into the [CellGemma plan](../state/roadmap/cellgemma/PLAN.md) on 2026-12-02, that a generation reaching the 8,192-token limit fails the run.

CellGemma writes a list of genes, from the largest predicted change to the smallest. When the list reaches 8,192 tokens, the model stops before its end marker. Liatir now uses the genes listed up to that point and records the event in the generation trace, the run summary (`controlsAtTokenLimit`) and the Results notes. Genes the model did not reach keep the dataset's expected response.

This is what the pinned reference code does. The [model card](https://huggingface.co/google/cellgemma-e4b/blob/6212145e0131d3744171739ea5232afc6aaa7c76/README.md) passes the decoded text to its parser and decoder without checking why generation stopped. It gives `max_new_tokens=8192` as the setting that "matches the evaluation setup" and states that earlier genes carry larger changes. G1 asks for parity with that reference, so a run that rejects what the reference accepts cannot pass it.

The two Tahoe A549 traces that hit the limit on 2026-12-11 were not loops. Each listed 4,096 signed genes, alternating up and down, with about 3,550 distinct genes. Panobinostat, the card's own example, changes thousands of genes. Repeated genes became more frequent towards the end of each list, which is a further reason against raising the limit: a longer list would add mostly repeats and would no longer match the reference.

Rejected:

- **Fail the run.** It discards a prediction the reference produces and blocks G1 on behavior Google ships.
- **Raise the limit.** The 16K context leaves room for about 12,000 new tokens, which may still not finish a list for a broad drug. The decoder also takes each list's length as an input, so every value would differ from the reference.
- **Ask Google first.** Their card already answers how the reference treats such output. Asking how often their evaluation hit the limit remains a useful, optional question.

Scientific accuracy is still judged separately against experimental measurements in G3, with its thresholds unchanged.
