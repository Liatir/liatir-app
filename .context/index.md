# Liatir Repository Context

`.context/` is the project's memory. Everyone who works on Liatir reads and
writes it — people and agents alike. It is not documentation *about* the work
kept to one side; it is where the work's decisions, state and hard-won lessons
live, so that neither a person returning after a month nor an agent starting a
fresh session has to re-derive them.

It is internal: the public documentation in `docs/` explains how to *use* Liatir
and is written for no-code users. `.context/` explains how Liatir is built and
maintained, and may go as deep as implementation details, state ownership, test
scripts and engineering constraints.

It is managed with [Syngraphe](https://syngraphe.dev): `syngraphe check` verifies
the context is initialized, structurally complete, internally consistent and
still current, and `syngraphe status` summarizes it. The context is plain
Markdown and stays complete and meaningful without the tool.

## Always relevant

- [`truth/architecture.md`](./truth/architecture.md) — core architecture
  principles, and the router into every deeper architecture document.
- [`truth/conventions.md`](./truth/conventions.md) — how this repository is
  worked in, including the rule that this directory is the only memory.
- [`state/current.md`](./state/current.md) — the canonical current project
  status and continuation order.

## When relevant

- [Claude Conjectures living research report](./state/roadmap/claude-conjectures.md) · [#60 first test](../showcases/claude-conjectures/report/60.md) · [#304 closure](../showcases/claude-conjectures/validation/304-sources/README.md#closure-on-22-december) · [#304 source update](history/claude-304-2026-12-22/claude-304-sources.md) · [#304 selection tests](history/claude-304-2026-12-22/claude-304-development.md) · [#304 artificial diagnostic](history/claude-304-2026-12-22/claude-304-engineering.md) · [#304 methods review](history/claude-304-2026-12-22/claude-304-methods.md) · [#304 structural decision](history/claude-304-2026-12-22/claude-304-structure.md) · [#304 pilot and decision](history/claude-304-2026-12-22/claude-304-pilot.md) · [#304 preliminary decision](./history/claude-304-preliminary-review.md) · [#304 checklist](history/claude-304-2026-12-22/claude-304-preliminaries.md) · [304, 252 and 279 decision](./history/claude-three-candidates-2026-12-20.md) · [#49 preliminary decision](./history/claude-49-preliminary-review.md) · [seven-case selection](../showcases/claude-conjectures/report/competition-2026-12-19.md) · [evidence standards](./decisions/conjecture-evidence.md) · [#229 preliminary findings](./history/claude-229-preliminary-review.md) · [archived review](./history/claude-conjectures-2026-12-19/README.md). Research worktree only. Keep the report updated with each decision. Human outcomes remain masked. External costs may be justified by scientific value.

- [CellGemma integration plan](./state/roadmap/cellgemma/PLAN.md) — research, architecture, validation and implementation handoff for local cellular perturbation prediction.

- [MedGemma research roadmap](./state/roadmap/medgemma.md) — deferred evaluation of local data extraction from example lab reports.

- [Liatir 1.0.0 implementation](./state/roadmap/liatir-1.0.md) — active workbench changes and verification evidence.

- [Command line and servers: what comes next](./state/roadmap/command-line-next.md) — the owner's order: JSON output, several runs at once, remote runs from the app; the engine out of the window after.

- [`.lia` media type registration](./state/roadmap/lia-media-type-registration.md) — the IANA template, ready for a maintainer to submit.

- [shadcn/ui across Liatir](./state/roadmap/shadcn-ui.md) — planned after the Quenta presentation mode: shadcn-svelte for the app, shadcn/ui React in presentations.

- [R and Native Plugin runtime implementation](./state/r-and-native-plugin-runtime-support.md).

- [Website download click counts](./truth/download-click-tracking.md) — minimal
  Cloudflare D1 counters and terminal access.

- `.context/state/roadmap/` — the live plans and ledgers: the
  canonical [Scientific AI Workbench product plan](./state/roadmap/scientific-ai-workbench.md),
  the active [Scientific Simulation Suite plan](./state/roadmap/scientific-simulation-suite.md)
  (docking, screening, trajectory analysis, systems and multicellular simulation),
  [Beta 1 readiness](./state/roadmap/beta-readiness.md), the
  [AI batch ledger](./state/roadmap/ai-batches.md), the
  [Runtime Box CI foundation](./state/roadmap/runtime-box-ci-foundation.md), the
  open [signed public distribution gate](./state/roadmap/release-signed-distribution.md),
  and the [Phase 3 implementation status](./state/roadmap/phase3-implementation-status.md).
- `.context/truth/` — what is stable: architecture, the `window.Liatir` and
  Rust command surfaces, AI Model and AI Tool boundaries, the testing strategy,
  and the working agreements addressed to agents.
- `.context/decisions/` — significant technical decisions with their
  rationale and what was rejected.

## Historical

- [OpenMM CUDA publication](./history/openmm-cuda-publication.md) — closed 2026-10-28 with
  `linux-x86_64-cuda12.9` published; it also records the WSL2 consumer and release-workflow
  defects it fixed, and what was left open.

- [Scientific Showcases documentation integration](./history/single-cell-showcase-docs-integration.md).

- [Completed single-cell study](./history/liatir_single_cell_showcase_codex_plan.md),
  [Windows/WSL2 execution evidence](./history/single-cell-showcase-wsl2-execution.md),
  and [final measured report](https://github.com/Liatir/liatir-app/blob/86a4542a2554032c8d1f79d6f07ef855e07af712/showcases/single-cell-foundation-benchmark/report/results.md).

- `.context/history/` — completed, superseded or closed operational
  context: the [status log](./history/status-log-2026-07-to-2026-09.md) that
  `state/current.md` accumulated until 2026-09-27, the gate evidence records, the
  closed [Scrollcase v3 adoption](./history/scrollcase-v3-adoption.md), the
  [Runtime Box production report](./history/runtime-box-production-report.md),
  the completed [pixi migration](./history/runtime-box-pixi-migration.md), and
  the completed [Scrollcase extraction](./history/scrollcase-extraction-plan.md)
  and [Liatir adoption](./history/scrollcase-p5-liatir-adoption.md) records.

## The rule

**A durable decision that is not written here does not exist.** It will be
re-derived, re-argued, and eventually reversed by accident. Write it down in the
same session you take it, and keep [current project status](./state/current.md)
true.

There is no separate agent memory. Nothing durable may live in a host-local note
file, an agent's private memory store, or a scratch directory: those are
invisible to everyone else and travel with no one. This is the one place.

## Running the site

`.context/` reads fine in an editor or on GitHub. It is also a VitePress site
when you want search and navigation:

- `npm run docs:internal:dev` — this site;
- `npm run docs:dev` — the public product documentation;
- `npm run docs:all:build` — both, before a larger documentation handoff.

Both sites use VitePress local search.
