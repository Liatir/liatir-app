# Command line and servers: what comes next

The owner set this order on 2026-12-07, after the command line shipped in 1.1.0
(see [the headless decision](../../decisions/headless-cli-linux-only.md)). One at a time, in
this order:

1. **JSON output.** Every command takes `--json` and prints one machine-readable JSON document
   instead of text, so a script reads the outputs, the Result and the failure reason without
   parsing prose. Implemented on 2026-12-07; see
   [the decision](../../decisions/headless-cli-linux-only.md#json-output). `npm run test:cli`
   passed 36 of 36 in WSL2 with its ten `--json` cases. Not released yet: the next version's
   release notes must name it, and the "Coming in the next version" notes in
   `docs/command-line/overview.md` and `docs/command-line/commands.md` must go.
2. **Several runs at once, handed to the Liatir already running.** Today a second Liatir for
   the same Linux user stops with status 3, because two processes writing the same workspace
   files would silently drop each other's Results. Instead, a command that finds Liatir
   running sends it the run and follows it: the running Liatir executes it beside the others,
   as one more Job, and the command prints its progress and exits with its status. One process
   still writes the files, so the reason for the lock stays satisfied. The app already runs
   several different pipelines at once (`runtimeByPipeline` in
   `frontend/src/lib/stores/pipeline.svelte.ts`); whether the same saved pipeline can run
   twice at once is unverified.
3. **Running on a remote server from the app.** The most important of the three for the
   owner: the desktop app on a laptop sends a run to Liatir on a lab server and shows its Jobs
   and Results. It builds on 1 and 2.

**Later: the engine out of the window, to make the command line truly headless.** The owner's
target architecture is one pipeline engine, independent of the interface, shared by the app and
the command line. It must be done, after the three above and not instead of them, and **the
owner decides when** (2026-12-07): do not start it unasked. The recorded path keeps the engine's TypeScript
and runs it outside the WebView, so both surfaces keep producing identical scientific output;
a rewrite in Rust stays rejected, as in the headless decision. Rust would not make runs
faster: the engine only coordinates, while the heavy work already runs outside it, as native
processes or as WASM in Rust's `wasmtime`. What leaving the window buys is no WebView and no
Xvfb on servers.
