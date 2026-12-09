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
2. **Several commands at once, through one background Liatir.** Today a second Liatir for
   the same Linux user stops with status 3, because two processes writing the same workspace
   files would silently drop each other's Results. The owner agreed this design on 2026-12-07:
   - Every `liatir` command hands its work to a hidden background Liatir over a local socket
     that only the same Linux user can open, prints what it reports and exits with its status.
     The first command starts that background Liatir; it ends by itself when no command is
     left. Only it writes the files, so the reason for the lock stays satisfied. Not the first
     command doing everyone's work: its terminal would stay blocked until the others finished,
     and its Ctrl+C would stop their runs.
   - **Safe by default: one command at a time, as before.** A second command waits its turn
     instead of being refused. How many commands run at once is a setting, `parallel runs`,
     changed in the app's Settings or with `liatir settings --parallel-runs <n>` (a server has
     no window). It applies to command-line runs only; the app keeps running its pipelines
     together as it does today.
   - **AI Tool steps always run one at a time**, whatever the setting: two AI Models on one
     GPU usually crash for lack of memory instead of just going slower. The app had the same
     risk; on the owner's word it now waits too (2026-12-07).
   - Tools differ hugely in cost, and the cost depends on the data, so Liatir does not guess a
     weight per tool. The thread count each tool uses is not touched either: with some tools it
     changes the results.
   - Steps inside one pipeline keep running one after another (owner, 2026-12-07).
   - With the app open, a command still stops with status 3, as today.
   Found in the code before starting: the engine keeps one run state per saved pipeline (and
   one for every single-tool run), so the same pipeline twice, or two tools, could not run
   together; switching workspace cancels the runs in progress; and every command settled
   leftover runs at its start, which with several commands would mark live runs interrupted.
   Each pipeline step already writes into its own `runs/<runId>/`, so parallel runs cannot
   overwrite each other's files.
   Implemented on 2026-12-07; see
   [the decision](../../decisions/headless-cli-linux-only.md#several-commands-at-once). Each
   command's run now has its own run state, the queue opens a workspace only when nothing runs,
   and leftover runs are settled once per workspace opening. `npm run test:cli` passed 47 of 47
   in WSL2, with its new cases: a command waiting its turn, three runs at once with
   `--parallel-runs 3` (their reports written within 3 s of each other), Ctrl+C on one command,
   a killed command, a killed background Liatir, another environment and another workspace.
   Then, the same day and on the owner's request: AI Models one at a time in the app too, the
   wait shown in the terminal, and `liatir status`; `npm run test:cli` passed 50 of 50.
   Not released yet: the next version's release notes must name it, and the "Coming in the next
   version" notes in the two command-line pages and in `docs/ai/guide.md` must go.
3. **Running on a remote server from the app.** The most important of the three for the
   owner: the desktop app on a laptop sends a run to Liatir on a lab server and shows its Jobs
   and Results. The owner agreed the plan on 2026-12-08, with its tests on GitHub and never on their
   computer: a server is added once, with its address and user name; beside Run, the person chooses
   this computer or that server, which must have Liatir installed; Liatir copies the files there and
   the laptop can be turned off; the results come back to the app. Implemented on 2026-12-08; see
   [the decision](../../decisions/remote-runs.md). Its test passed on GitHub the same day, and
   on 2026-12-09 also with the app on Windows and macOS, which found and fixed three faults: Plugins
   failed on a server with a Node older than 22, a connection lost on Windows while files were copied
   ended the run, and Liatir took half a minute to start on some servers. The app from the
   Microsoft Store has not been tried. Not released: the next version's release notes
   must name it, and the "Coming in the next version" note in `docs/pipeline/servers.md` must go.

**Later: the engine out of the window, to make the command line truly headless.** The owner's
target architecture is one pipeline engine, independent of the interface, shared by the app and
the command line. It must be done, after the three above and not instead of them, and **the
owner decides when** (2026-12-07): do not start it unasked. The recorded path keeps the engine's TypeScript
and runs it outside the WebView, so both surfaces keep producing identical scientific output;
a rewrite in Rust stays rejected, as in the headless decision. Rust would not make runs
faster: the engine only coordinates, while the heavy work already runs outside it, as native
processes or as WASM in Rust's `wasmtime`. What leaving the window buys is no WebView and no
Xvfb on servers.
