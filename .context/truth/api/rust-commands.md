# Rust Commands

All backend functionality is exposed through `lia_*` Tauri commands. Call them with `api.invoke(cmd, args)` from the frontend. Every command listed here must be declared in `src-tauri/permissions/liatir-bridge.toml` — the invoke handler registration alone is not sufficient.

## Filesystem

### lia_fs_paths

```typescript
api.invoke('lia_fs_paths') → { data: string; cache: string }
```

Returns the absolute paths to the app data directory and cache directory. Use `data` as the base for writing run records, module files, and tool output.

```typescript
const { data, cache } = await api.invoke('lia_fs_paths') as { data: string; cache: string }
// data  = "/Users/alice/Library/Application Support/com.liatir.app"
// cache = "/Users/alice/Library/Caches/com.liatir.app"
```

---

### lia_file_size

```typescript
api.invoke('lia_file_size', { path: string }) → number
```

Returns file size in bytes. Use to display human-readable file sizes and to populate `RunOutputFile.size`.

```typescript
const bytes = await api.invoke('lia_file_size', { path }) as number
const mb = (bytes / 1_048_576).toFixed(1)
```

---

### lia_read_file_text

```typescript
api.invoke('lia_read_file_text', { path: string }) → string
```

Reads a text file at an absolute path and returns its full content. Not suitable for binary or very large files — use `lia_preview_file` for large text files.

```typescript
const json = await api.invoke('lia_read_file_text', { path: jsonPath }) as string
const data = JSON.parse(json)
```

---

### lia_write_file_path

```typescript
api.invoke('lia_write_file_path', { path: string; content: string }) → void
```

Writes text content to an absolute path. Creates all parent directories if they do not exist.

---

### lia_preview_file

```typescript
api.invoke('lia_preview_file', { path: string; lines: number }) → string
```

Reads the first `lines` lines of a file using a `BufReader` — efficient for any file size. Returns early once `lines` newlines have been read rather than reading the entire file into memory.

```typescript
const preview = await api.invoke('lia_preview_file', { path, lines: 100 }) as string
```

Default lines per format used in the Data page:
- FASTQ: 40 (10 complete 4-line records)
- FASTA: 50
- VCF: 100
- SAM: 60
- BED / GTF: 50

---

### lia_fs_copy

```typescript
api.invoke('lia_fs_copy', { src: string; dest: string }) → void
```

Copies a file from `src` to `dest`. Used by the **Save as…** action in `ToolResultView`.

---

### lia_file_save

```typescript
api.invoke('lia_file_save', { defaultName?: string }) → string
```

Opens the native OS save dialog. Returns the path the user chose. Throws if the user cancels.

```typescript
const dest = await api.invoke('lia_file_save', { defaultName: 'trimmed_R1.fastq.gz' }) as string
await api.invoke('lia_fs_copy', { src: outputPath, dest })
```

---

## Job runner

Liatir spawns external processes as **jobs**. Each job gets an ID that you use to track and retrieve its output.

### lia_jobs_spawn

```typescript
api.invoke('lia_jobs_spawn', { cmd: string; args: string[]; cwd?: string }) → { jobId: string }
```

Spawns a process. Returns immediately with a job ID. The process runs in the background; stdout and stderr are buffered.

```typescript
const { jobId } = await api.invoke('lia_jobs_spawn', {
  cmd: 'fastp',
  args: ['--in1', r1, '--out1', out1, '--json', statsPath],
}) as { jobId: string }
```

---

### lia_jobs_status

```typescript
api.invoke('lia_jobs_status', { jobId: string }) → JobEntry
```

```typescript
interface JobEntry {
  jobId: string
  cmd: string
  status: 'running' | 'finished' | 'failed'
  exitCode?: number
  startedAt: number    // Unix ms
  finishedAt?: number
}
```

Poll this in a loop until `status !== 'running'`.

---

### lia_jobs_get_output

```typescript
api.invoke('lia_jobs_get_output', { jobId: string; since?: number }) → string
```

Returns the buffered stdout + stderr for the job. `since` is an optional byte offset for incremental reads during streaming.

---

### lia_jobs_kill

```typescript
api.invoke('lia_jobs_kill', { jobId: string }) → boolean
```

Sends SIGKILL to a running job. Returns `true` if the signal was delivered.

---

## Dependency checks

### lia_deps_check

```typescript
api.invoke('lia_deps_check', { name: string }) → { available: boolean; version?: string }
```

Checks whether `name` is in the system PATH and attempts to parse its version string (via `--version` or `-v`).

```typescript
const { available, version } = await api.invoke('lia_deps_check', { name: 'bcftools' }) as {
  available: boolean
  version?: string
}
// { available: true, version: '1.20' }
```

---

## .lia plugin runtime

### lia_liatir_read_manifest

```typescript
api.invoke('lia_liatir_read_manifest', { path: string }) → object
```

Opens the `.lia` ZIP archive at `path`, validates that `_sig` contains exactly `LIATIR/1`, and returns the parsed `manifest.json` object. Throws if the signature is invalid or the manifest cannot be parsed.

Call this before `lia_liatir_run` to surface validation errors early (e.g., on import).

```typescript
const manifest = await api.invoke('lia_liatir_read_manifest', { path: liaPath })
```

---

### lia_open_files_take

```typescript
api.invoke('lia_open_files_take') → string[]
```

Returns and empties the queue of `.lia` paths the operating system handed to
Liatir: a double-click, "Open with", or a command-line path. Windows and Linux
pass them as launch arguments (a second launch forwards them through
single-instance), macOS as a `RunEvent::Opened`. Each arrival also emits
`app:open-files` to the main window. Only the main window drains the queue
(`frontend/src/lib/stores/opened-plugin-files.ts`), at startup and on each
event, and imports every path through `liaPluginsStore.importFromPath`.

---

### lia_headless_take, lia_headless_print, lia_headless_finish

```typescript
api.invoke('lia_headless_take') → LiatirHeadlessHostBatch | null
api.invoke('lia_headless_print', { id: number, text: string, error: boolean }) → void
api.invoke('lia_headless_finish', { id: number, status: LiatirHeadlessExitStatus }) → void
```

The `liatir run` family of commands (`docs/command-line/`). Rust reads the
command line before the app starts (`src-tauri/src/bridge/headless.rs`). A
command is a small client (`src-tauri/src/helpers/command_client.rs`) that hands
its work over a private socket to the background Liatir, started as
`liatir --command-host` with its window hidden and, without a display, inside
Xvfb (`src-tauri/src/helpers/xvfb.rs`); `src-tauri/src/helpers/command_host.rs`
serves the socket. `lia_headless_take` hands the frontend the commands that
arrived since it last asked, each with an id, the ids of those whose terminal
went away, and the commands waiting for this background Liatir to end, which
`liatir status` reports; it returns `null` when the process is the app. The frontend
queues and runs them (`frontend/src/lib/headless/runner.ts`, `queue.ts`),
writes to a command's terminal with `lia_headless_print` — standard output, or
standard error when `error` is set — and ends it with `lia_headless_finish`.
After the last command the background Liatir ends. Rust emits
`headless:changed` when commands arrive or go away. The last two fail when the
process is not the background Liatir, so the app can never print to a terminal.
Types and exit statuses are in `packages/liatir-core/src/headless.ts`.

---

### lia_remote_connect, lia_remote_call, lia_remote_file, lia_remote_put, lia_remote_fetch

```typescript
api.invoke('lia_remote_connect', { server: LiatirServer, password: string | null }) → void
api.invoke('lia_remote_call', { server: LiatirServer, words: string[], input: string | null }) → object | null
api.invoke('lia_remote_file', { path: string }) → LiatirRemoteFile
api.invoke('lia_remote_put', { server: LiatirServer, runId: string, index: number, path: string, jobId: string }) → void
api.invoke('lia_remote_fetch', { server: LiatirServer, runId: string, dest: string, jobId: string }) → void
```

Pipelines run on a server; see [the decision](../../decisions/remote-runs.md). Each
command makes one SSH connection (`src-tauri/src/bridge/remote.rs`), except
`lia_remote_file`, which only describes a local file. `lia_remote_connect` checks that
the server lets Liatir in and has a Liatir it can work with; with a password, it first
makes the server let Liatir in. `lia_remote_call` runs `liatir --remote <words>` there and
returns the JSON it answers. `lia_remote_put` sends a file, and `lia_remote_fetch` brings
the run's folders back into `dest`, a path in Liatir's data; both show their progress on a
Job, and stopping the Job stops them. All fail with a `LiatirRemoteError`. Only
`frontend/src/lib/remote/` and the servers store call them.

---

### lia_liatir_run

```typescript
api.invoke('lia_liatir_run', {
  path: string
  inputs: Record<string, unknown>
  workspaceId?: string
  jobLabel?: string
  jobKind?: string
  metadata?: Record<string, unknown>
}) → { jobId: string } | { ok: boolean, value?: unknown, stdout?: string, stderr?: string }
```

Validates the bundle signature and executes the runtime declared by its
manifest. Node, Python, R and Native return a Job spawn acknowledgement; the caller must
wait for terminal `lia_jobs_status`, drain `lia_jobs_get_output`, and read the
`__LIATIR_RESULT__` marker before treating the Plugin as settled. The optional
workspace, label, kind and metadata fields attribute that Job to its owning run.
WASM uses an in-process Job with the same settlement marker. Legacy synchronous
responses remain accepted by the frontend.

```typescript
const result = await api.invoke('lia_liatir_run', {
  path: liaPath,
  inputs: {
    reads: '/data/sample.fastq.gz',
    threshold: 20,
  },
  workspaceId: '__test__',
  jobKind: 'pipeline-step',
  metadata: { pipelineRunId, pipelineId, nodeId },
})
```

::: warning Node.js required
`lia_liatir_run` will fail if `node` is not in PATH. Check availability with `lia_deps_check` before calling.
:::


### R and Native Plugin management

The shared `LiatirPluginRuntimesAPI` in `packages/liatir-core/src/index.ts` is
exposed as `window.Liatir.pluginRuntimes`:

- `status(path)` calls `lia_liatir_runtime_status`: R interpreter/library readiness
  or Native host-target/trust readiness, without executing analysis code.
- `prepare(path)` calls `lia_liatir_runtime_prepare`: restore the bundled R lock
  into its isolated library; returned status must be ready before claiming success.
- `trustNative(path)` calls `lia_liatir_native_trust`: explicitly authorize the
  exact Native bundle bytes. Only the desktop bridge may perform this action.

Plugin IPC can inspect status but cannot prepare global R libraries or grant
executable trust. Both runtimes propagate the existing dev session context.
