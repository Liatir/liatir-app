# Headless runs are Linux-only and reuse the app's own engine

Decided on 2026-12-04. The `lia` rename below was published the same day as
`@liatir/cli` 2.0.0. The commands were implemented on 2026-12-05:
`src-tauri/src/bridge/headless.rs` reads the command line,
`src-tauri/src/helpers/xvfb.rs` provides the display, and
`frontend/src/lib/headless/` runs the command in the hidden window. The public
guide is `docs/command-line/`.

## Context

Liatir cannot run without its window today. The pipeline engine — ordering
steps, running each tool, settling Jobs and Results — lives in the frontend
(`frontend/src/lib/stores/pipeline.svelte.ts`, `runSavedPipeline`), not in Rust.
Rust only spawns processes and stores files. The `liatir` CLI in
`packages/liatir-cli` is for Plugin authors and does not run pipelines. Local MCP
can start a saved pipeline, but it needs the open app and a user's approval.

## Decision

**`liatir run <name>` runs anything that produces a Result, by name, by
starting the same app with its window hidden.** That covers a Native Tool, an
AI Tool, a Plugin, a Script, an External Workflow or a saved pipeline:

```text
liatir run fastqc --input input=sample.fastq
liatir run "Align samples" --workspace "Project A" --input reads=sample.fastq
```

The user never builds anything. For a single step the command itself wraps it
as a one-step execution and hands it to the pipeline engine, the same path
`runSavedPipeline` and MCP use, with the same frozen input contract and
validation. One entry point covers every family, so no per-family runner is
duplicated, and the output is identical to the app's. Input files are imported
into the workspace's Data, and Results land where the app shows them. The
command prints progress to the terminal and exits with a status that reports
success or failure.

`liatir help <name>` lists the inputs a tool, Plugin or pipeline takes. Setup
that is done by clicking in the app gets its own commands, because a server has
no interface: `liatir models install <name>`, `liatir plugins import <file.lia>`
(reusing `importFromPath`), `liatir pipelines import <file>` (the format the
Pipelines page already exports) and `liatir list`. Building pipelines and
viewing Results stay in the app.

**The command ships with complete public documentation.** A "Command line"
section of the public site (`docs/command-line/`, in the Resources menu next to
Local MCP) documents every command and flag, how inputs are given, what the
command prints, its exit codes, the Xvfb behavior and `--install-xvfb`, and
worked examples for a server, cron and CI. It is written in the same change as
the commands, not before: a guide describing a command users cannot install
yet only misleads them. A test fails when a command the CLI accepts has no
documentation, so the two cannot drift apart. The owner asked for this on
2026-12-04.

**An input is named by its field key**, such as `input` for FastQC's file, and
by `<step>.<key>` only when two steps of a pipeline share a key; a pipeline
variable by its label (`frontend/src/lib/headless/inputs.ts`). Keys are stable,
while labels are prose that changes with the interface.

**One Liatir at a time per Linux user.** The app and the background Liatir
that runs commands would rewrite the same workspace files, so whichever starts
second stops: a command exits with status 3, the app says commands are running
and closes. The lock is a file lock on `liatir.lock` in the app data directory,
which the operating system releases when the process ends, even on a crash.
Letting both run was rejected: neither side reloads what the other writes, so
the last writer would silently drop the other's Results. Commands themselves
share one background Liatir; see [Several commands at once](#several-commands-at-once).

**Supported on Linux only.** Servers are Linux. Windows and macOS headless runs
are not a goal; there the desktop app is the product.

**When there is no display, the app provides one.** If neither `DISPLAY` nor
`WAYLAND_DISPLAY` is set, the app starts Xvfb itself and runs inside it, with
WebKitGTK forced onto software rendering. Without that, the web process dies
under real load under Xvfb, which has no GPU device; see
`headlessWebKitEnvironment` in `tests/e2e/support/tauri-process.mjs`. The
kernel stops Xvfb when Liatir's main thread ends (`PR_SET_PDEATHSIG`), however
Liatir ends. Xvfb's own `-terminate` was rejected after it failed in WSL2 on
2026-12-05: it ends Xvfb when its last client disconnects, so a program that
connected for a moment first — WSL2 does at boot, on display 0 — ended it before
Liatir connected, and a client that lingered (GLib's session bus under cron)
kept it open forever. The app also gives GLib
an unreachable D-Bus address. Under cron, no bus is then started for nothing; on
a server people sign in to, GTK no longer waits half a minute, at every start,
for desktop services that fail to start there (measured on a GitHub machine on
2026-12-09: `liatir list` took 31 seconds, and 1 without the bus).

**When Xvfb is missing, the app offers to install it:** `Install Xvfb? [Y/n]`,
Enter means yes. It installs through the system package manager, which asks
for the administrator password itself.

**Scripts accept the install with `--install-xvfb`.** The flag names exactly
what it permits: installing system software with administrator rights.
`--yes` and `--auto` were rejected as too generic.

**When no terminal is attached (cron, CI), the command does not ask.** It
stops at once with an error that names `--install-xvfb`. There is no timeout.
The app knows immediately that no one can answer, so waiting only adds delay.
Accepting by default when a timeout expires would install software without
consent, and the package manager would then block anyway on an administrator
password no one can type.

## JSON output

Added on 2026-12-07, the first of the owner's three command-line upgrades (see
[what comes next](../state/roadmap/command-line-next.md)).

**`--json`, on every command, prints one JSON document on standard output,
whatever happens.** Its shape is `LiatirHeadlessJson` in
`packages/liatir-core/src/headless.ts`; the public reference is
`docs/command-line/commands.md`.

- Standard output holds the document alone, and progress is not printed. Error
  messages still go to standard error, so a person sees why, and the document's
  `error` carries the same text.
- `status` is always the exit status, and every failure carries `error`. A run
  that started and failed (status 1) still reports its run, because its Result
  exists.
- Each command builds its text and its document from the same values, in the
  same function (`frontend/src/lib/headless/runner.ts`), so the two cannot
  disagree.
- What Rust refuses before the frontend starts — a wrong command line, not
  Linux, no display, Liatir already open — and a Liatir that stops early print
  the failure document too (`print_failure` in `headless.rs`). A command line
  that does not parse honors any `--json` in it.
- **Standard output is reserved for the command.** When a headless process
  starts, it keeps a copy of standard output for what the command prints and
  points its own standard output at standard error (`reserve_stdout`).
  Anything else that writes there — a tool's process, a library, the package
  manager installing Xvfb — lands with the messages instead of inside the
  document, where one stray byte breaks it. Auditing each of the app's process
  launches instead was rejected: the next one added would break JSON silently.

Rejected: **progress on standard error under `--json`**, which would mix it with
the messages that explain a failure (a person who wants progress runs the
command without `--json`); and **one JSON line per event**, more than a script
needs to read an outcome. Live progress for remote runs from the app belongs to
that feature's own protocol, not to this flag.

## Several commands at once

Decided with the owner on 2026-12-07, the second command-line upgrade.

**Every command hands its work to one background Liatir.** The first command
starts it (`liatir --command-host <fingerprint> <socket>`, in a session of its
own); every command connects to `liatir.sock` in the data folder (mode 0600,
peer uid checked), prints what it reports, and exits with its status. The
background Liatir ends when no command is left, or 60 s after starting if its
first command never arrives. Its output goes to `command-host.log`. It is the
only process writing the workspace files, so the single-writer rule above
holds.

**The default is safe: one command at a time, as before.** A second command
waits for its turn instead of failing. The limit, `parallelRuns`, is a kept
setting, changed in the app's Settings or with `liatir settings
--parallel-runs <n>` (1 to 64, `LIATIR_PARALLEL_RUNS_MAX`). It applies only to
commands.

- **Steps inside a pipeline stay sequential.** The owner chose to keep that.
- **AI Models run one at a time in every Liatir, the app included**, whatever
  the setting: two on one GPU usually run out of memory. The owner extended it
  from commands to the app on 2026-12-07. The turn
  (`frontend/src/lib/ai/model-turns.ts`) is taken in `runAIPython`, the one place
  an AI Model starts, so pipeline steps, model pages and commands all take it,
  and a run's time limit does not count the wait. A waiting run is a logical Job
  (`ai-model-turn`): Jobs lists and stops it, and it survives a page change. A
  turn kept only by the page was rejected because the run would be invisible; a
  lock in the model's Python because it would alter the script that runs. The
  command's terminal says that it waits.
- **`liatir status`** shows what runs and what waits. It starts no background
  Liatir and is admitted whatever its environment, since it only reads.
- `list`, `help`, `settings` and `status` take no place in the queue.
- **One workspace open at a time.** Opening another cancels runs in progress, so
  a command naming another workspace waits until nothing runs, and every
  command behind it waits too, so none is overtaken forever
  (`frontend/src/lib/headless/queue.ts`).
- **Each command's run has its own runtime state** (`runtimeKey: cli:<runId>`),
  so the same pipeline, or two single tools, can run at once.
- **Ctrl+C stops only its command:** the closed connection aborts its run,
  which is recorded as cancelled.
- **A background Liatir that dies takes its tools with it.** Its commands see the
  connection close, and once it is gone from the process list they stop every
  process left in its session: SIGTERM, then SIGKILL after 5 s. A tool that puts
  itself in a session of its own escapes this; none of Liatir's does on Linux.
  Having the kernel stop each Job with Liatir, as it does Xvfb, was rejected: it
  acts when the *thread* that started the Job ends, which would kill healthy
  Jobs, and it does not reach a tool's own children.
- **A command from another environment waits.** The run uses the background
  Liatir's environment (PATH, conda, CUDA variables), so a command whose
  environment fingerprint differs — the app version, the program, and every
  variable except those that only describe the terminal (`SESSION_VARIABLES`
  in `command_host.rs`) — waits until the commands running finish, then gets a
  background Liatir of its own. Running it with the wrong environment would
  silently change which tools it finds. An AppImage mounts itself in a new
  folder at each launch and writes it into variables; the fingerprint replaces
  that folder with a placeholder, or no two AppImage commands could ever share
  a background Liatir.

Rejected:

- **Several independent Liatir processes** sharing the workspace files: the
  single-writer problem above, again.
- **Guessing each tool's cost** to decide how many run at once. Nothing in the
  catalog measures it reliably, and a wrong guess overloads a server. The owner
  picks the number; per-tool thread counts are left as they are.
- **Refusing a second command, as before.** A script would have to retry by
  itself.
- **Letting the app take commands while it is open.** The app's state belongs to
  the person at the window; a command must not switch their workspace.

## Command names

**`liatir` is the app; the Plugin authoring command becomes `lia`.** Runs
use `liatir run …`. The npm package keeps its name, `@liatir/cli`; only its
`bin` changes, in a new major version (2.0) with a release note.

The two already collide on Linux. The Debian package installs the app as
`/usr/bin/liatir` (`scripts/build-desktop-linux-adhoc.mjs`), and
`npm install -g @liatir/cli`, as `docs/plugins/getting-started.md` instructs,
installs a second `liatir`. Whichever comes first on `PATH` wins, usually the
npm one. Whether this also breaks launching the app from the desktop menu is
unverified; check it when implementing.

The collision also broke `lia dev` on Linux: when the app is not running, it
starts it by running `liatir`, which found the npm command itself.

`liatir` stays with the app because that is what a user typing the product's
name expects, and a server should not need Node.js only to run a pipeline.
`lia` is short and names the `.lia` file it builds. Plugin authors are
developers and few, so the rename costs them little.

The package keeps no `liatir` alias, because the alias is the collision. Node
Plugin projects call the command from their `package.json` scripts, so
`lia update` rewrites `liatir build`, `liatir dev` and the other Plugin
commands there to `lia`, after its install succeeds. The npm README explains
the upgrade. The public site, whose guides say `lia`, waited for 2.0 to reach
npm.

## What was rejected

**Running only saved pipelines.** A server has no interface on which to build
even a one-step pipeline, so every single-tool run would need a desktop first.

**Moving the engine out of the window** (into Rust or a separate Node
process). It would take months, touch the most correctness-sensitive code in
the product, and risk the app and the command producing different scientific
results.

**Xvfb always on, even with a display.** It exists only on Linux, and it would
force every Linux desktop user to install it for a feature most never use.
Hiding the window costs nothing.

**Bundling Xvfb inside the app.** It is a system graphics component whose
pieces differ across distributions; every distribution already packages it.

**Only printing the install command.** Asking and installing is easier for the
user.

**Keeping `liatir` for both commands, or renaming the app instead.** The first
keeps the collision. The second breaks the installed command name every Linux
user already has, to spare a small number of Plugin authors.

**One `liatir` that also handles the Plugin commands.** The app and the Plugin
tooling are different programs, Rust and Node.js; joining them would make a
server install Node.js, or the app forward to it.
