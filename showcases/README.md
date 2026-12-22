# Liatir Scientific Showcases

Scientific studies carried out with Liatir, with protocols, measured results,
limitations and reproducibility evidence. The public
[Showcases documentation](https://liatir.com/showcases/overview) presents the
studies; each directory here is its canonical technical package.

## Studies under review

[Claude Conjectures](claude-conjectures/README.md) includes a catalog audit, five draft protocols, a [preliminary review of frog BRCA1](claude-conjectures/report/229-literature.md), a [focused comparison of seven alternatives](claude-conjectures/report/competition-2026-12-19.md), a [review of chromosome joins in moths](claude-conjectures/report/49-feasibility.md) and a [comparison of 304, 252 and 279](claude-conjectures/report/three-2026-12-20.md). The [304 preliminary review](claude-conjectures/report/304-feasibility.md) examines a possible inherited RNA editing signature. The [masked pilot](claude-conjectures/report/304-pilot.md) reproduced the Vienna annotation counts in Liatir. The [structural review](claude-conjectures/report/304-structure.md) found two possible two-arm copies and no independently cleared families. The [methods review](claude-conjectures/report/304-decision.md) identified a direct competing audit. An [artificial diagnostic](claude-conjectures/report/304-engineering.md) showed how an exact junction filter can lose changed partial copies. The [selection study](claude-conjectures/report/304-development.md) rules out changing only arm proportions at fixed rates and documents two failed controls. The [source update](claude-conjectures/report/304-sources.md) records a grant under review and candidate controls for inheritance and duplication. [304 closed](claude-conjectures/validation/304-sources/README.md#closure-on-22-december) without a test of human editing. The [next study](claude-conjectures/report/60.md) targets two DNA forms in rotifers using raw sequencing data.

## Studies

| Study | Scope | Technical package | Large artifacts |
| --- | --- | --- | --- |
| [Single-cell foundation models vs established baselines](https://liatir.com/showcases/single-cell-foundation-benchmark) | Two datasets; ten completed configurations and two documented UCE blockers. No uniform pretrained advantage was observed. | [Protocol, results, figures and evidence](single-cell-foundation-benchmark/README.md) | [Zenodo DOI](https://doi.org/10.5281/zenodo.23187931) |

Source, small results, figures and validation records belong in Git. Large data,
embeddings and complete reproducibility archives belong in the study's external
artifact record. Each package states what its archive contains, what was actually
verified, and which failures or limitations remain.
