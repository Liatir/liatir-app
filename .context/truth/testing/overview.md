# Testing Liatir

Liatir is a local Tauri desktop app. Production-grade tests must exercise the
native bridge whenever a feature depends on filesystem access, dependencies,
jobs, AI runtimes, viewer capture, sidecars, or `.lia` execution.

C++ Plugin SDK compiler checks use `LIATIR_CMAKE` (an installed CMake executable)
and, for WASM, `WASI_SDK_PATH`. The compiler-dependent unit/desktop cases opt in
through these variables; flag/scaffold regressions run without them. This keeps
C++17/libcurl/WASI author prerequisites optional for unrelated workflows. Full
C++ signoff must run both targets, including the Native -> WASM file pipeline.

## Test Layers

- `npm run test:fast`
  Runs the test matrix fast profile. Today this is the unit/contract layer and
  writes a JSON and Markdown report under `tests/.artifacts/reports`.

- `npm run test:verify`
  Runs the production handoff profile: unit tests, SDK type generation, core
  build, frontend check, frontend build, and root TypeScript compile. This is
  the default non-native quality gate for regular implementation work.

- `npm run test:ui`
  Runs the matrix native UI profile. It prepares a Tauri WebDriver-enabled test
  binary and runs native E2E specs against the real desktop webview.

- `npm run test:ui:visual`
  Runs the matrix visual profile. It prepares the Tauri test binary and runs the
  visual screenshot comparison suite.
- `npm run test:visual:update`
  Intentionally replaces visual baselines using the current Tauri test binary.
  Normal visual runs fail when a baseline is missing instead of silently
  creating one.

GitHub Actions runs the repository CI at every push to `main` and for pull
requests that change code, weekly, and on manual dispatch. Until 2026-12-08 direct
pushes waited for the weekly run, to spare macOS runners; for this repository, public,
GitHub's standard runners are free.

**Effective tests come before cheap ones** (owner, 2026-12-09): the app must be tested in
every respect by automation, since the owner cannot test it by hand, and small costs on
GitHub are accepted for that. GPU runs and heavy AI suites still need asking first (see
AGENTS.md).

Runtime Box workflows have their own trigger and cost policy and are not
described by that general rule. Heavy model-native jobs resolve to reviewed
on-demand self-hosted runner profiles; hosted jobs are coordination/preflight
only. The older foundation workflow still has path-filtered push/schedule
triggers and a standard hosted OS fixture matrix. Its relationship to the P5
Scrollcase adapter changes is currently under review: do not widen or trigger
that matrix as an incidental consequence of a normal push, and never treat a
queued job as authorization to start a self-hosted runner.

- `LIATIR_RUN_HEAVY_AI=1 npm run test:heavy:ai`
  Runs the gated heavy AI profile. This can exercise large AI Model catalog
  checks and, when `LIATIR_HEAVY_AI_INSTALL=1` is also set, install selected
  heavy models through the real UI. Never add model downloads to default test
  profiles.

- `npm run test:full`
  Runs the full matrix in dependency order. Heavy suites are included in the
  profile but skipped unless heavy mode is enabled. Use this for periodic broad
  confidence checks.

- `npm run test:full:continue`
  Runs the full matrix and keeps going after a failed suite. Use this when the
  goal is to discover as many failures as possible in one pass. Treat downstream
  failures carefully if an upstream build or prepare step failed.

- `npm run test:full:heavy`
  Runs the full matrix with `LIATIR_RUN_HEAVY_AI=1` and heavy suites enabled.
  This is for explicit heavy runtime checks, not normal development loops.

- `npm run test:full:heavy:install`
  Runs the full matrix with heavy AI installation enabled. This may download
  large runtime dependencies and model files. Use `LIATIR_HEAVY_AI_MODELS` to
  restrict the model IDs being installed.

- `npm run test:unit`
  Fast TypeScript contract/helper tests. Use this for pure registry contracts,
  parsers, path display helpers, and other deterministic logic. The command builds
  `liatir-core` first: e2e-spec loading checks use plain Node child processes, which
  cannot use Vitest's source aliases and need the compiled package on clean checkouts.

- `npm run test:tauri`
  Full native E2E tests. This builds the frontend, compiles the Tauri bridge,
  builds the debug Tauri binary with the `wdio` feature, then runs the custom
  Tauri E2E harness against the real native webview.

- `npm run test:tauri:dev-smoke`
  Starts the real `npm run dev` flow with isolated test app storage, waits until
  the Tauri debug binary starts, then stops the process group. This catches
  config drift between normal development and the test-only WebDriver build.

- `npm run test:tauri:run`
  Runs the native E2E suite against an already-built
  platform-specific debug app. On macOS it prefers the app bundle; on Windows
  and Linux it drives the freshly compiled native executable. Use this after
  `npm run test:tauri:prepare` while iterating on tests.

- `npm run test:visual`
  Runs the visual smoke suite. The harness captures PNG screenshots from the
  native webview and compares them against baselines in
  `tests/e2e/__snapshots__`. Missing baselines fail unless the dedicated update
  command is used.

- `npm run test:quality`
  Runs unit tests, the normal `npm run dev` smoke check, native Tauri E2E tests,
  and the visual smoke suite. Use this before handing off larger UI/runtime
  changes.

## Test Matrix

The orchestrator lives in `tests/run-test-matrix.mjs`; suite definitions live in
`tests/test-matrix.mjs`.

The matrix exists so Liatir can scale from fast checks to expensive scientific
runtime tests without mixing their risk profiles:

- default profiles never download heavy models;
- heavy suites require `--include-heavy` plus `LIATIR_RUN_HEAVY_AI`;
- model installation requires the additional `LIATIR_HEAVY_AI_INSTALL=1`;
- every suite writes a dedicated log file;
- every run writes `tests/.artifacts/reports/latest.json` and
  the latest Markdown report;
- every run writes `tests/.artifacts/reports/latest-failures.json` and
  the latest failures Markdown report;
- timestamped report copies are kept under the same reports directory.
- artifacts older than `LIATIR_TEST_ARTIFACT_TTL_DAYS` are pruned
  automatically from reports, screenshots, Tauri logs, visual diffs, and stale
  test app storage. The default is 7 days. Set a negative value to disable
  cleanup for debugging.

The `App UI tests` workflow (`.github/workflows/ui.yml`), started by hand, runs the
suites of the `ui` profile on GitHub's Linux, Windows and macOS machines: the app is
built as `test:tauri:prepare` builds it, with the Native Tools box reused, and Windows
runs the native tools in WSL2 as a person's computer does. A failed run keeps
`tests/.artifacts/` for a week. To find out why a suite fails, start it with only that
suite (`suites`) and with every request to the app logged (`trace`, which sets
`LIATIR_E2E_TRACE=1`): `gh workflow run ui.yml -f suites=<id> -f trace=true`.
`-f heavy=true` adds the rest of the `all` profile: `heavy-ai-e2e` installs a real AI Model
through the app on Linux and Windows (MHCflurry, which runs without a graphics card, through
WSL2 on Windows), and `visual-e2e` compares the screens on the Mac. With
`command-line.yml -f models=true` it is how every suite runs before a release (owner,
2026-12-10: a release only after all of them).

GitHub's free Mac (`macos-15`) has 7 GB of memory, and every AI Model built for a Mac asks for
8, so no AI Model installs there; bigger Macs need a paid GitHub plan (measured 2026-12-10).
Its screen is 1024x768, so the app's window is 1024x681, and the screens' pictures in
`tests/e2e/__snapshots__/` are taken on that machine: `gh workflow run ui.yml
-f suites=visual-e2e -f pictures=true` takes them again and keeps them in the run's
`ui-tests-macOS` artifact, to look at one by one before committing them.

Both that workflow and `command-line.yml` (the server tests) run Windows twice, the second
time with the app installed as the Microsoft Store installs it
(`scripts/install-store-test-package.mjs`). That is the Store's package, built from the
production configuration with `DISTRIBUTION=msix`, around the test binary built with
`build-tauri-test-binary.mjs --store`; only its identity differs, with an alias the tests
start it through, and it is signed with a certificate made for the run. Windows runs a
packaged app apart: its own files sit in a folder nobody may write to, and what it writes in
its user's AppData may be kept out of other programs' sight. So the tests run it with the
machine's real profile, never an isolated one, and read its files as any other program does;
the harness empties the app's folders before each run instead (`LIATIR_E2E_PACKAGE_FAMILY`),
and refuses to do so off GitHub's own machines. It runs every suite but the installer
lifecycles and the command line.

Useful commands:

```bash
npm run test:fast
npm run test:verify
npm run test:ui
npm run test:ui:visual
npm run test:visual:update
npm run test:full
npm run test:full:continue
LIATIR_RUN_HEAVY_AI=1 npm run test:heavy:ai
LIATIR_RUN_HEAVY_AI=1 npm run test:full:heavy
LIATIR_RUN_HEAVY_AI=1 LIATIR_HEAVY_AI_INSTALL=1 LIATIR_HEAVY_AI_MODELS=instadeep-nt-v2-50m-multi-species npm run test:heavy:ai
LIATIR_HEAVY_AI_MODELS=instadeep-nt-v2-50m-multi-species npm run test:full:heavy:install
```

Use `LIATIR_HEAVY_AI_MODELS` as a comma-separated list when a heavy test should
target specific model IDs. Keep defaults conservative, then expand targeted
runs as runtime boxes stabilize.

When a suite fails, first open the latest failures Markdown report.
It summarizes the failed suite, command, log path, E2E report path, failing E2E
test names, and screenshots when available. The complete machine-readable data
lives in `tests/.artifacts/reports/latest-failures.json`.

## Native Harness

The E2E runner lives in `tests/e2e/run-tauri-e2e.mjs`.

It intentionally owns the native lifecycle:

- launches the compiled Tauri binary directly;
- prefers the binary inside the debug `.app` bundle so frontend assets and
  bundled resources resolve like the real app;
- sets a test-only app storage root;
- starts the embedded WebDriver server through the `wdio` Cargo feature;
- creates the WebDriver session with standard `fetch`;
- drives the native webview through a small fetch-based WebDriver client;
- captures failure screenshots and Tauri logs under `tests/.artifacts`;
- writes per-test JSON reports when `LIATIR_E2E_REPORT` or `--report` is set.

The custom session creation is deliberate. The upstream WebdriverIO runner
currently fails to create a session against the embedded Tauri WebDriver server
in this local Node/toolchain combination, while the same server works through
standard `fetch`.

## Isolation

E2E tests launch Liatir with a fresh per-run test-only `HOME`, `XDG_DATA_HOME`,
`XDG_CACHE_HOME`, and `XDG_CONFIG_HOME` under `tests/.artifacts/home`. This
prevents tests from reading or mutating the developer's real Liatir app data in
Application Support and prevents a recent test run from contaminating the next
one.

The dev smoke check uses the same isolation pattern under
`tests/.artifacts/home-dev-smoke`.

## Command line on Linux

`npm run test:cli` (`scripts/run-command-line-e2e.mjs`, suite
`command-line-e2e` of the `ui` profile, Linux only) runs every command and
error case of `docs/command-line/` against the debug binary that
`npm run test:tauri:prepare` builds, or the one `LIATIR_CLI_BINARY` names. Each
command runs with no display and only `PATH` and an isolated `HOME`, as cron runs
it, so the app must start its own Xvfb. After each, the suite checks the exit
status and output the guide documents, that standard error holds only Liatir's
own lines, and that no Xvfb or D-Bus daemon outlives it; it also kills a running
command and expects its Xvfb gone, and runs FastQC twenty times in a row.

`liatir models install` downloads, so the default run never calls it. Suite
`command-line-models-e2e` (`npm run test:cli -- --models`, in the `heavy-ai`
profile, gated by `LIATIR_RUN_HEAVY_AI=1` and `LIATIR_HEAVY_AI_INSTALL=1`)
installs MHCflurry Class I Presentation, the smallest AI Model with a Linux box
(about 0.8 GB, under a minute on a fast line), checks `list` and a second
install, and runs MHC-I Epitope Prediction with it on a short protein.

`.github/workflows/command-line.yml` runs the suite where no local machine can.
One runner builds the unsigned packages and, from them, the
[package archive](../../decisions/linux-package-archive.md) signed with a key
made for the run. A clean Ubuntu runner, a real server with no display, serves it
on localhost and installs Liatir as the install guide says (`apt install liatir`),
then runs `--xvfb-install`, which removes the Xvfb package and lets Liatir install
it at its question (answered through `script`, which gives the command a terminal)
and with `--install-xvfb` (that mode refuses to start unless sudo needs no
password), then the whole suite against `/usr/bin/liatir` and against the
AppImage. Fedora and openSUSE containers install with `dnf install liatir` and
`zypper install liatir` and make Liatir install Xvfb with their package manager.
The `models` input adds `--models`. It runs by hand and at every push to `main`
that changes the app. The packages pass between runners as an artifact deleted
when the tests end. Dispatched with `published` after a release,
it builds nothing and installs the released Liatir from the real archive at
`updates.liatir.com` in clean Ubuntu, Fedora and openSUSE containers instead.

The same workflow tests [pipelines run on a server from the app](../../decisions/remote-runs.md),
with `npm run test:remote` (`scripts/run-remote-run-e2e.mjs`): a Linux, a Windows
and a Mac runner each build the app and drive it against a real Linux server on
the same machine, an Ubuntu 24.04 with Liatir from those packages, reached through SSH.
The server keeps Ubuntu's own Node, older than 22, with which Plugins once failed to
start; the suite refuses a newer one, as GitHub's own put first on its Linux machines.
On Windows it is in WSL2, with its desktop turned off; on macOS in a virtual
machine of Lima, which only the Macs with an Intel processor can hold, although
Liatir ships for Apple silicon alone. One case analyzes 1 GB of reads with fastp
and seqkit on the server and cuts the connection while they go there and while
the trimmed ones come back. On Windows the app runs from a folder with a space in
its name, as `ssh` starts Liatir to get the server's password.

Under WSL2, WSLg mounts `/tmp/.X11-unix` read-only and Xvfb cannot create its
socket, which no server does; the suite then reruns itself in a private mount
namespace with a writable one. One case it cannot reach: the first command right
after the distribution starts, when WSL2 connects to display 0 for a moment. With
Xvfb's `-terminate` that ended the display before Liatir connected, every time;
`wsl --terminate Ubuntu` before a single run reproduces it.

## Tooling Choice

Tauri on macOS uses WKWebView, which Playwright cannot reliably drive as a
native desktop webview. Native E2E tests therefore use the embedded Tauri
WebDriver server and a small WebDriver client implemented in the harness.

Playwright can still be added later for browser-only checks, but it must not be
used as the primary quality gate for features that depend on the native Tauri
bridge.

Use the native E2E harness for app behavior, state persistence, Jobs, Results,
AI Model installs, dependency resolution, and viewer capture. Use Playwright only
for browser-only surfaces such as public docs or isolated web components that do
not require the Tauri bridge.

`tests/e2e/specs/00-pipeline-lifecycle.e2e.mjs` is the baseline pipeline
lifecycle gate. It covers per-pipeline isolation across navigation, off-page
completion, deterministic failure, and interrupted-run reconciliation after a
webview reload, including exactly-once Results identity and native child Job
attribution. It also kills a real long-running child process and verifies the
distinct `killed` Job, `cancelled` Result, and unrelated-pipeline states. Its
typed minimap2-to-samtools fixture additionally verifies stdout-to-artifact
streaming, output-to-input transfer, and scientific Result provenance.

`tests/e2e/specs/execution-spine.e2e.mjs` is the common execution-spine gate.
Its five native cases cover independent logical Job settlement, standalone API
Connector success and cancellation, standalone Native Tool Job/Result identity,
WASM Plugin success/failure/progress/logs/off-page cancellation, and resumable
dependency download after cancellation through a real HTTP Range request.

`tests/e2e/specs/scientific-artifacts.e2e.mjs` is the focused Gate 4 native
test. It verifies streamed size, SHA-256 and HDF5 identity through the real
bridge, reloads persisted AnnData metadata, and proves that profile, validation,
digest and transformation lineage remain visible in Data and Results. Pure
compatibility, backward-version, mutation and Single-cell Embedding adoption
cases live in the `scientific-artifact-*` and
`single-cell-artifact-adoption` unit suites.

`tests/e2e/specs/single-cell-lighthouse.e2e.mjs` is the focused Gate 5 native
test. It opens a profiled AnnData Result with a bounded embedding preview,
verifies artifact identity, validation, projection and plotted points, adds both
outputs to Data, reopens them in the standalone viewer, and creates the saved
single-cell preset with typed output references. The
`single-cell-lighthouse` unit suite covers preview parsing, projection
precedence, compatibility rejection and preset wiring. It deliberately uses a
bounded local fixture and does not download or execute a heavy AI Model.

`tests/e2e/specs/single-cell-index-distribution.e2e.mjs` is the ready-made
reference lifecycle gate. `scripts/run-single-cell-index-e2e.mjs` creates a tiny
deterministic index archive and an ephemeral signing key, serves the signed
catalog from loopback, then drives the real Tauri app through the dropdown. It
proves verified installation, one archive request across a second reuse call,
and exact removal from both native storage and the installed list. The ordinary
native run skips this spec without its fixture; `single-cell-index-e2e` is a
declared suite in the `ui` and `all` profiles.

At Gate 5 closure on 2026-08-13, the focused Gate 5, artifact, pipeline
lifecycle and execution-spine suites passed after the main implementation. Two
later parser/PCA edge-case fixes pass their focused unit tests and
`test:verify`. The focused suite was subsequently rerun against the final Gate
6 Tauri binary and remained green 1/1.

`tests/e2e/specs/external-workflow-nextflow.e2e.mjs` is the focused Gate 6
native test. It requires system-installed Nextflow and Java and is skipped
unless `LIATIR_E2E_NEXTFLOW=1` is set. Its three cases use one saved definition
directly and twice in a pipeline, verify declared output handoff and engine
provenance, exercise a real process failure and owner-scoped cancellation, and
reconcile an interrupted External Workflow Result exactly once after reload.
The fixture is small and local; it does not download scientific data or a model.

Prepare and run it on macOS or a graphical Linux host with:

```bash
nextflow -version
java -version
npm run test:tauri:prepare
LIATIR_E2E_NEXTFLOW=1 node tests/e2e/run-tauri-e2e.mjs tests/e2e/specs/external-workflow-nextflow.e2e.mjs
```

`NXF_OFFLINE=true` may be added only when the selected Nextflow engine JAR is
already present in `NXF_HOME`. This is useful for a deterministic offline rerun,
but an empty offline cache is expected to fail before the product test.

Nextflow support on Windows uses the explicit native-app-to-WSL2 backend rather
than a native Windows runtime. Gate 6 keeps two distinct proofs. For native
Linux inside WSL2, keep the checkout in the Linux filesystem, compile a
separate Linux binary there, confirm it is x86_64 ELF, and run the suite under
Xvfb:

```bash
uname -m
nextflow -version
java -version
npm run test:tauri:prepare
file src-tauri/target/debug/liatir
LIATIR_E2E_NEXTFLOW=1 xvfb-run -a node tests/e2e/run-tauri-e2e.mjs tests/e2e/specs/external-workflow-nextflow.e2e.mjs
```

Record the E2E report plus `npm run test:verify`, `cargo test`, `cargo clippy
--tests`, `uname -m`, and `file` output. This remains Linux product evidence,
not evidence for the Windows app.

For the native Windows app, install Nextflow and Java inside an x86_64 WSL2
distribution, prepare a Windows binary, and run both the product suite and its
two-process restart companion from Windows PowerShell:

```powershell
wsl.exe --exec uname -m
wsl.exe --exec nextflow -version
wsl.exe --exec java -version
npm run test:tauri:prepare
$env:LIATIR_E2E_NEXTFLOW = '1'
node tests/e2e/run-tauri-e2e.mjs tests/e2e/specs/external-workflow-nextflow.e2e.mjs
npm run external-workflow:test:wsl-restart
```

The main suite starts from the real Windows UI. In addition to the common
direct, pipeline, output, failure, cancellation, and reload assertions, it
checks the reported WSL2 x86_64 runtime, the real `wsl.exe` provenance command,
mapped Linux paths, Job backend metadata, the per-run control lifecycle, and
that no token-owned process survives cancellation. The restart companion uses
two separate Tauri processes sharing isolated app data. The first persists a
real running Nextflow tree and its control identity; the second proves startup
cleanup kills that exact tree, preserves the original Job/Result parent, and
does not duplicate the interrupted Result after reload.

Gate 6 closed on 2026-08-14. The Windows app-to-WSL suite passed 3/3 and its
restart companion passed 2/2 phases. The independently compiled Linux x86_64
ELF app passed 3/3 under Xvfb. Both checkouts passed 51 files / 296 tests in
`npm run test:verify`, Rust tests, and `cargo clippy --tests`; exact platform
versions and limitations are recorded in
[Gate 6 Nextflow cross-platform evidence](../../history/gate-6-nextflow-cross-platform.md).

### Gate 7 desktop Beta lifecycle

Every supported desktop platform has two deliberately separate local gates: a
package gate that builds and inspects the format the product actually ships,
and a lifecycle gate that drives two native app processes against one isolated
test-owned home. Each orchestrator refuses to run off its own platform, and the
matrix skips the other platforms' suites instead of failing them.

```bash
# macOS arm64
npm run desktop-beta:package:macos
npm run test:tauri:prepare
npm run desktop-beta:test:macos

# Windows x86_64
npm run desktop-beta:package:windows
npm run test:tauri:prepare
npm run desktop-beta:test:windows

# Linux x86_64
npm run desktop-beta:package:linux
npm run test:tauri:prepare
npm run desktop-beta:test:linux
```

The macOS package gate creates an ad-hoc-signed app and DMG, disables updater
artifacts, verifies the signature and disk image, mounts the DMG and checks the
packaged executable. The Windows package gate builds the real NSIS installer,
requires the installer and both the packaged and installed executables to report
Authenticode `NotSigned`, then silently installs into a test-owned directory and
lets the generated uninstaller remove it again. The Linux package gate builds the
`.deb`, `.rpm` and AppImage, checks the ELF architecture, reads the Debian
package contents and version, checks the RPM and AppImage magic, and requires
that no updater signature was produced. None of the three is public release
evidence and none of their artifacts may be published.

The lifecycle gate proves one-time migration and restart recovery, then removes
the installed application and proves workspace state and Results remain. macOS
drives the build output because re-signing a debug WebDriver bundle changes how
macOS launches it; Windows and Linux drive the installed copy itself.

The Windows package gate needs a POSIX shell and `jq` on the Windows host: the
`*conf` scripts are shell scripts, and `npm run prodconf` now resolves the Git
for Windows shell explicitly through `scripts/run-conf.mjs`. It deliberately
does not fall back to `System32ash.exe`, which is the WSL launcher.

`tests/e2e/specs/app-update.e2e.mjs` covers the explicit update UI and verifies
that application restart is refused while a logical Job is running. A real
signed updater A-to-B test remains blocked on release signing inputs and must
not be replaced by weakening updater signatures.

Never reload the webview with a bare `browser.execute(() => window.location.reload())`.
The document is torn down before WebView2 acknowledges the command, so the call
never returns and the run sits on the harness's 600-second script timeout rather
than failing. Use `reloadLiatirApp` from `tests/e2e/support/liatir-app.mjs`: it
defers the reload by one turn and then confirms it against a new
`performance.timeOrigin`. The single-cell lighthouse hung exactly this way on its
first native Windows run.

### Driving the pipeline canvas

`tests/e2e/specs/pipeline-editor.e2e.mjs` authors a pipeline through the UI —
add two steps from the real menu, drag a wire between their handles, then read
the result back off the rendered canvas. Four things about the canvas and the
harness have to be respected together, and each of them was found by a silent
failure rather than an error.

The embedded WebDriver server synthesizes **mouse events only**. A real
`POST /actions` pointer sequence arrives in the page as `mousemove` /
`mousedown` / `mouseup` and never as `pointerdown` / `pointermove` /
`pointerup`. Connecting two handles works because Svelte Flow binds
`onmousedown` and then tracks the drag on the document with `mousemove` /
`mouseup`. **Moving a node does not work at all**: `XYDrag` is built on d3-drag,
which listens for pointer events, so a node drag is silently ignored — the node
simply stays where it was. Do not write a test that depends on dragging a node
until that gap is closed.

A node reaches the DOM **before** xyflow has measured it, and an unmeasured node
is held at `visibility: hidden`. It then occupies no hit-testable area, so a
wire cannot be dropped on it and a screenshot does not show it. Counting
`.svelte-flow__node` elements marches straight past that: wait for every node to
be `visibility: visible` with a non-zero box before aiming anything at it.

The drop target is resolved by xyflow with `elementFromPoint`, so a wire lands
only if the target handle is genuinely under the cursor. That is why the drag is
driven through WebDriver rather than by dispatching events at the handle
elements: events aimed straight at an element skip the hit test, and with it the
most likely way for this feature to break.

Each edge draws **two** paths — the visible wire plus a wider transparent one
that only widens its click target. Count `path.svelte-flow__edge-path`, not
`path`, or one connection reads as two.

The editor is deliberately **not** in the visual smoke. Captured twice from the
same binary it differs by about 2% of pixels, diffusely, across the whole window
— above the suite's 1% threshold — while `/jobs` captured the same way differs
by 0%. Its coverage is the functional spec above, which asserts real geometry
instead of pixels.

For the complete macOS regression run, also execute:

```bash
node tests/e2e/run-tauri-e2e.mjs tests/e2e/specs/app-update.e2e.mjs tests/e2e/specs/single-cell-lighthouse.e2e.mjs
LIATIR_E2E_NEXTFLOW=1 node tests/e2e/run-tauri-e2e.mjs tests/e2e/specs/external-workflow-nextflow.e2e.mjs
```

On macOS these GUI tests may need to run outside a restricted shell sandbox so
WebKit and LaunchServices can expose the embedded WebDriver. A process that
stays alive while the WebDriver port never opens, with `hiservices` connection
errors in the Tauri log, is harness permission evidence rather than a Nextflow
failure.

The current evidence, unclaimed release checks and Windows/WSL continuation are
recorded in
[Gate 7 Beta 1 — macOS evidence](../../history/gate-7-beta1-macos.md).

`npm run pipeline:test:settlement-restart` is the process-restart companion.
The first Tauri process persists an active pipeline plus direct AI Model,
Plugin, Native Tool and API Connector executions. The second process reconciles
one interrupted Result for each owner, leaves downstream pipeline work pending,
and reloads once more to prove that no Result is duplicated.

`npm run test:ui` is green on native Windows x86_64 as of 2026-08-19: 31 passed,
0 failed, 24 skipped. It had been 19 passed / 17 failed / 19 skipped, and the
first step of fixing it was running every failing spec on its own — sixteen of
the seventeen failed in isolation too, so they were real rather than one spec
inheriting another's state.

It is green on macOS arm64 as of 2026-08-20 with the same counts, 31 passed / 0
failed / 24 skipped, and the profile at 5 passed / 0 failed / 2 skipped. That
was the first execution of the complete profile on macOS — earlier macOS
evidence ran individual specs and the orchestrated lifecycle gate — and it
passed unchanged, which is what confirms the Windows fixes above are inert on
POSIX rather than merely intended to be.

Two rules came out of that work and are worth keeping:

- **Assert against stable selectors, not product copy.** Several suites waited
  on visible text ("Quenta ready", "No AI Models match your search.") that the
  product had legitimately changed. Cards, empty states and the Quenta provider
  badge now expose `data-testid`, `data-model-id` and `data-state`.
- **A fixture that shells out has to be cross-platform.** The pipeline fixtures
  wrote fake native tools as `#!/bin/sh` scripts. Windows cannot execute those,
  and Rust spawns through `CreateProcess`, which will not run a `.cmd` shim
  either, so they are now one small compiled executable copied under each tool
  name — the approach the Runtime Box security fixture already used.

**On Windows, close VS Code's hold on the frontend before `test:ui`.**
`test:tauri:prepare` runs `npm ci --prefix frontend`, which first deletes
`frontend/node_modules`. On 2026-12-04 VS Code's language tooling had
`lightningcss.win32-x64-msvc.node` loaded. Windows refused to unlink it
(`EPERM`), and `npm ci` stopped after deleting most of the other packages,
`vite` and `svelte` among them. To recover, run `npm install --prefix frontend`,
which fills the gaps around the locked file. Then restore
`frontend/package-lock.json` with `git checkout`: that npm version adds only
`"peer": true` markers to it. While the editor keeps the file open, run the
prepare steps after `npm ci` by hand. Find the holder by listing processes whose
modules include `lightningcss`.

Five Quenta cases are skipped behind `LIATIR_E2E_QUENTA_UNIMPLEMENTED`. They
specify structured reports, the `report` deep-link intent, restoring the selected
chat after a reload and re-attaching to an in-flight response — none of which the
product implements yet. Keep them as the specification of that work; do not
weaken them to make the suite green.

`tests/e2e/specs/dependencies.e2e.mjs` proves the Native Tools the application
ships. It asks the bridge what environment is bundled, spawns a bare tool name
through the same Jobs resolver pipelines use, and requires the version that ran
to be the one the build manifest records — a host tool at another version fails
there, which is the point. It also carries a path containing a space, and on
Windows requires a network location to be refused with an instruction rather
than forwarded to the tool. The heavy managed-binary gate it replaced is gone
with the installer; see the
[Native Tool support matrix](../../state/roadmap/native-tool-support.md).

## Writing New Tests

Add native E2E specs under `tests/e2e/specs`. A spec exports a `tests` array:

```js
export const tests = [
  {
    name: 'opens the sandbox workspace',
    async run({ browser, expect }) {
      // Use browser commands against the real Tauri webview.
    },
  },
];
```

Use native E2E tests for:

- dependency install/check/update flows;
- AI Model install/remove/run flows;
- pipeline execution and Jobs page behavior;
- viewer rendering, fullscreen, screenshot capture;
- real filesystem persistence and analysis-run finalization.
- page navigation while a process is running;
- per-entity disabled states, especially pipeline runs and AI Model jobs;
- visible error hygiene and path sanitization.

Use unit tests for:

- source-of-truth registry invariants;
- parsers and output adapters;
- path sanitization and display helpers;
- deterministic data transformations.

Do not install heavy models or large dependencies in the default smoke suite.
Put those in explicit, opt-in tests with clear names and timeouts.

Heavy AI tests should mark each test with `heavy: true`. If a test needs an
extra opt-in switch, set `requiredEnv` on the test object:

```js
export const tests = [
  {
    name: 'installs selected heavy AI Models',
    heavy: true,
    requiredEnv: ['LIATIR_HEAVY_AI_INSTALL'],
    async run({ browser, expect }) {
      // Install through the real UI.
    },
  },
];
```
