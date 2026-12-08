# Pipelines run on a server from the app

Decided on 2026-12-08. The owner asked for the third item of
[what comes next for the command line](../state/roadmap/command-line-next.md): the app on a laptop
runs a pipeline on a Linux server, the laptop can be turned off, and the Result comes back.

## Decision

**The app reaches the server over SSH, with the computer's own `ssh`, and runs
`liatir --remote <verb>` there**, one short connection per verb. The server opens no port and runs
no service of ours: whoever may sign in to it may run on it. The verbs are `hello`, `prepare`,
`put`, `start`, `status`, `stop` and `fetch`; `run` is internal.

| Part | Where |
| --- | --- |
| Shared types | `packages/liatir-core/src/remote.ts` |
| The app's connections | `src-tauri/src/bridge/remote.rs` |
| The run, its Job and its Result | `frontend/src/lib/remote/runs.svelte.ts` |
| What a pipeline takes along | `frontend/src/lib/remote/graph.ts` |
| The server's verbs | `src-tauri/src/helpers/remote_server.rs` |
| The run on the server | `frontend/src/lib/headless/runner.ts` |

**The run belongs to the server once it has started.** It is a `liatir` command like any other, in a
session of its own, so it joins the server's queue and follows its `parallel runs` setting. Its whole
state is a folder, `remote/runs/<run id>/` in the server's data folder. In the app, all it takes to
find the run again is its own record in `executionRuns`, whose identity names the server; such a
record is not marked interrupted when the app starts.

**Nothing is copied before the server has said it can run it.** `prepare` sends the graph alone, and
the server answers with the Plugins and AI Models it lacks. A Plugin is matched by name and version,
since each computer gives its Plugins random ids. Files are kept by their SHA-256, so a file that
several runs use is sent once.

**An error before the start ends the run; after it, only the person does.** Once the run goes on
there, a lost connection is tried again for as long as it takes, since giving up would lose a run
that may take days. Stopping a run whose server cannot be reached ends it in the app and says that it
may go on there.

**Every file of the Result comes back.** `fetch` sends the folders of the run and of its steps, and
the output files that are elsewhere, where a Plugin put them itself. The app changes the server's paths in the
Result to its own (`frontend/src/lib/remote/report.ts`).

**The password is used once and never kept.** Liatir signs in with a key of its own, in its data
folder, or with the person's keys. When the server accepts none, the app asks for the password, adds
its key to the server's `authorized_keys` with it, and forgets it. `ssh` gets the password from
Liatir's own program as its `SSH_ASKPASS`, through the environment of that one process.

## Limits of the first version

- Pipelines only. A pipeline with an API Connector request, a Script or an External Workflow is
  refused, with the name of the step: they depend on things only this computer has.
- The editor offers only the AI Models installed on this computer.
- What was copied to the server stays there, in `remote/` in its data folder.
- A Plugin that returns the path of a file it wrote itself chooses where, on a server as in the app.
  If it chooses one place for all its runs, a later run replaces the file of an earlier one. A file
  returned as content is safe: since 2026-12-08 Liatir saves it in the folder of its run.

## Rejected

- **A service of ours that listens on the server**: a port to open, an identity to invent and a
  process to keep alive, for what SSH already does.
- **An SSH library in Rust**: a large dependency that would read none of the person's own SSH
  settings. Windows, macOS and Linux include `ssh`.
- **One connection open for the whole run**: the run would depend on it, or the code would have to
  handle both a lost connection and a kept one.
- **Keeping the password** in the system's keychain: a key does the same and can be withdrawn on the
  server.

## Tests

`npm run test:remote` (`scripts/run-remote-run-e2e.mjs`) drives the real app, on Linux, Windows and
macOS, against a real Linux server on the same machine, reached through SSH. It changes the machine as
root, so it runs only on GitHub, as the jobs "The app on … and a server" of
`.github/workflows/command-line.yml`. See [the testing strategy](../truth/testing/overview.md).
