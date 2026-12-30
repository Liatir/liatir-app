# Liatir Scientific Showcases

Scientific studies carried out with Liatir, with protocols, measured results,
limitations and reproducibility evidence. The public
[Showcases documentation](https://liatir.com/showcases/overview) presents the
studies; each directory here is its canonical technical package.

## Studies under review

[Claude Conjectures](claude-conjectures/README.md) includes a catalog audit, five draft protocols, a [preliminary review of frog BRCA1](claude-conjectures/report/229-literature.md), a [focused comparison of seven alternatives](claude-conjectures/report/competition-2026-12-19.md), a [review of chromosome joins in moths](claude-conjectures/report/49-feasibility.md) and a [comparison of 304, 252 and 279](claude-conjectures/report/three-2026-12-20.md). The [304 preliminary review](claude-conjectures/report/304-feasibility.md) examines a possible inherited RNA editing signature. The [masked pilot](claude-conjectures/report/304-pilot.md) reproduced the Vienna annotation counts in Liatir. The [structural review](claude-conjectures/report/304-structure.md) found two possible two-arm copies and no independently cleared families. The [methods review](claude-conjectures/report/304-decision.md) identified a direct competing audit. An [artificial diagnostic](claude-conjectures/report/304-engineering.md) showed how an exact junction filter can lose changed partial copies. The [selection study](claude-conjectures/report/304-development.md) rules out changing only arm proportions at fixed rates and documents two failed controls. The [source update](claude-conjectures/report/304-sources.md) records a grant under review and candidate controls for inheritance and duplication. [304 closed](claude-conjectures/validation/304-sources/README.md#closure-on-22-december) without a test of human editing. The [rotifer study](claude-conjectures/report/60.md) has its first public report, listed below.

## Studies

| Study | Scope | Technical package | Large artifacts |
| --- | --- | --- | --- |
| [Single-cell foundation models vs established baselines](https://liatir.com/showcases/single-cell-foundation-benchmark) | Two datasets; ten completed configurations and two documented UCE blockers. No uniform pretrained advantage was observed. | [Protocol, results, figures and evidence](single-cell-foundation-benchmark/README.md) | [Zenodo DOI](https://doi.org/10.5281/zenodo.23187931) |
| [Do rotifers remove segments of their own DNA?](https://liatir.com/showcases/rotifer-dna-segments) | Exploratory. Two versions of the same DNA remain after one chromosome copy is lost, at 23 of 23 places against 1 of 59 controls, and at 12 of 12 against 1 of 23 where a single copy is left. Both planned tests before these analyses ended unresolved. A planned test on long molecules of one of those lines was positive, at 8 of 8 places already seen against 0 of 11. In 20 of 20 lines grown from single eggs, the share of each version stayed close to that of the founding animals. In six of six single wild animals, one animal holds both versions on the same chromosome copy. Whether the same few nuclei hold all segments is unresolved: two segments met 15 times where chance gives 0.7, in a library with slightly too few contacts for the published rules. Two related species share about a third of the segments at the same places, rare in both, at 105 of 300 and 116 of 388 places against 2 of 1,822 controls. | Rules, results and code: [other lines](claude-conjectures/pilot/60/other-lines/README.md), [single copy](claude-conjectures/pilot/60/one-copy/README.md), [long molecules](claude-conjectures/pilot/60/long-molecules/README.md), [single eggs](claude-conjectures/pilot/60/single-eggs/README.md), [single animals](claude-conjectures/pilot/60/single-animals/README.md), [nuclei](claude-conjectures/pilot/60/nuclei/README.md), [two species](claude-conjectures/pilot/60/species/README.md) | None. All inputs are public. |

Source, small results, figures and validation records belong in Git. Large data,
embeddings and complete reproducibility archives belong in the study's external
artifact record. Each package states what its archive contains, what was actually
verified, and which failures or limitations remain.
