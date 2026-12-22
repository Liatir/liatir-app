# Which Claude Conjectures can public data settle?

> Archived review of 19 December 2026. This preserves the initial literature, catalog and feasibility work. Only repository links have been rebased. For current instructions read the [preliminary plan](../../state/roadmap/claude-229-preliminaries.md). The study is paused.

**Review draft, 19 December 2026. No biological analyses have run.** This is a proposed Scientific Showcase. All biological numbers below describe published work. The new observations in this package concern catalog coverage, data availability, overlap and software capabilities.

**Current planning focus · [#229, frog BRCA1](brca1-study.md).** The owner requested an in-depth plan for this candidate after discussing academic value. The next proposed step is a literature and [sample inventory](datasets/brca1-inputs.csv) review only. The original cross-catalog priority scores below remain available for comparison.

## Original catalog recommendation

The feasibility ranking favored [#266](https://conjectures.claude.com/genome-gazing/266). When related bacteria differ in the length of the gap between two genes, is the difference unusually often about one full twist of DNA or a multiple of it? Compare genes that point apart with genes that point together. The comparison can fail, the needed records are small, and a result either way would clarify how broadly the pattern applies. It cannot tell us what caused the pattern.

For #266 the proposed first step was a local check of data independence, sample size and a small reproduction on old records. This is deferred. Keep new outcomes sealed. A feasible study requires enough unrelated comparisons after removing material Anthropic may have seen. No adequate independent set has yet been certified for any finalist. The [first metadata count](datasets/manifest.md#spacers) leaves at most 38 genera under a simple naming rule, falling to 23 in the curated-copy subset. The proposed minimum is 30 before testing statistical power.

| Priority | Question that could change the conclusion | What remains beyond the data |
| --- | --- | --- |
| 1 · [#266](protocol.md#spacers) · 83.75 | Does the pattern survive equal weight for each bacterial group and removal of the strongest group? | Mutation versus natural selection |
| 2 · [#229](protocol.md#frogs) · 82.5 | Is a DNA repair gene really missing in the examined frogs, or was it overlooked? | How the frogs survive |
| 3 · [#49](protocol.md#moths) · 80 | Do independently collected moths contain the same unusual joins between chromosome fragments? | How the joins formed and whether parents passed them on |
| 4 · [#273](protocol.md#ears) · 77.5 | Do five inner-ear genes disappear together more often than equally well selected gene sets? | Effects on hearing or balance |
| 5 · [#290](protocol.md#mc38) · 72.5 | Do mouse samples called MC38 really separate into at least four genetic groups? | Exact tumor histories and which stock was first |

Scores are priorities out of 100, never probabilities of truth. The last question is deliberately narrower than the catalog headline. [#152](report/assessment.md#reserves) is the nearest reserve if independent tumor data prove inadequate.

## Review package

- [Catalog audit, rankings, prior work and nine reserves](report/assessment.md) and [all 270 individual decisions](datasets/catalog.csv).
- [Proposed protocols](protocol.md) include source analyses, independent tests, negative controls and rules for a contrary or inconclusive result.
- [Dataset register](datasets/manifest.md) records identifiers, provenance conflicts and concrete separation checks. It is a metadata inventory. No study data are bundled.
- [Desktop, server and command-line execution with cost estimates](report/execution.md).
- [Internal research roadmap](../../state/roadmap/claude-conjectures.md) records the review boundary and continuation order.

After approval, follow the [existing Showcase](../../../showcases/single-cell-foundation-benchmark/README.md) for frozen protocols, small manifests, per-run evidence, measurements, limitations, failures and validation records. Large inputs and archives stay outside Git. No result, figure, publication, public documentation page or persistent archive has been created.
