---
title: Liatir Scientific Showcases
description: Scientific studies carried out with Liatir, with measured results, limitations, provenance and reproducibility artifacts.
---

# Liatir Scientific Showcases

Scientific Showcases document studies carried out with Liatir. Each study starts
with a scientific question and reports its methods, measured results, computational
costs and limitations. Failed or unavailable configurations remain part of the
record.

The documentation gives a readable account of each study. The repository holds
the technical package: protocol, source, results, figures and validation evidence.
Large data and reproducibility archives are distributed separately, with their
artifact record linked from the study.

## Single-cell foundation models vs established baselines

[Read the study](/showcases/single-cell-foundation-benchmark)

Do pretrained models preserve cell types and mix experimental batches better
than established methods? This study compares Geneformer and scGPT with PCA,
Harmony and scVI on two human single-cell datasets: PBMC and Pancreas. UCE was
requested but remained blocked, with both causes retained.

The measured results did **not** show a uniform advantage for pretrained
representations. scGPT was competitive on PBMC, while established approaches
remained particularly strong on Pancreas. Two datasets and one random seed do
not establish general superiority.

- [Technical study package](https://github.com/Liatir/liatir-app/tree/main/showcases/single-cell-foundation-benchmark)
- [Complete reproducibility artifacts: Zenodo DOI](https://doi.org/10.5281/zenodo.23187931)

## Do rotifers remove segments of their own DNA?

[Read the study](/showcases/rotifer-dna-segments)

Some DNA molecules of *Adineta vaga*, a microscopic animal, carry segments that
others lack. If that were ordinary inheritance, one of the two versions should
vanish where a line of animals has lost one chromosome copy. Both remained at 23 of
23 places, against 1 of 59 ordinary differences used as controls. Where a single copy
is left, they remained at 12 of 12 places, against 1 of 23. In 20 lines where every
generation came from a single egg, the proportions of the two versions stayed close to
those of the founding animals. And in six of six single wild animals of other species, one
animal holds both versions on the same chromosome copy. Two related species share about a
third of the segments at the same places, rare in both, so many are not recent insertions.

The study is exploratory. A first test failed. Two planned tests, half of another, one on
cell nuclei and one on small RNAs ended unresolved. The cause of the two versions is still
unknown.

- [Technical study package](https://github.com/Liatir/liatir-app/tree/main/showcases/claude-conjectures/pilot/60)

## Reading a showcase

Read the limitations alongside the results. A figure is an aid to inspection;
the underlying measurements and their definitions are the evidence. Resource
limits, hardware, missing results and the scope of each verification are reported
so readers can judge what the study supports and reproduce the saved analysis.
