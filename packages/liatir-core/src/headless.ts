/**
 * The commands of `liatir` on the command line: `liatir run`, `liatir help` and the setup commands a
 * server needs because it has no window to click in.
 *
 * The app parses its command line in Rust (`src-tauri/src/bridge/headless.rs`), because it must
 * decide whether to open a window before anything else starts. Every command is then handed to one
 * hidden background Liatir, which runs the commands of this Linux user, several at once when the
 * `parallelRuns` setting allows. The pipeline engine lives in its frontend, so Rust hands it each
 * parsed command in this shape, and the frontend reports back by printing lines and choosing the
 * command's exit status.
 */

/** One `--input <name>=<value>` exactly as typed; the frontend decides what the value means. */
export interface LiatirHeadlessInput {
  name: string;
  value: string;
}

/** What the command asks for. `workspace` is the `--workspace` name, when one was given. */
export type LiatirHeadlessRequest =
  | { command: "run"; name: string; workspace?: string; inputs: LiatirHeadlessInput[] }
  | { command: "help"; name: string; workspace?: string }
  | { command: "list"; workspace?: string }
  | { command: "models-install"; name: string }
  | { command: "plugins-import"; file: string }
  | { command: "pipelines-import"; file: string; workspace?: string }
  /** `liatir settings`; with `--parallel-runs`, it changes that setting first. */
  | { command: "settings"; parallelRuns?: number }
  /**
   * `liatir status`: what the background Liatir is doing. It never starts one, and it is answered
   * whatever environment it was typed in, since it only reads.
   */
  | { command: "status" }
  /** Whether this server can run a pipeline the app wants to send; `job` is a file (`remote.ts`). */
  | { command: "remote-check"; job: string }
  /** Runs a pipeline the app sent, whose files are at `files`, and writes `report` when it ends. */
  | { command: "remote-run"; job: string; report: string; files: string[]; workspace: string };

/**
 * A request with the directory it was typed in, against which relative file paths resolve, and
 * whether `--json` asked for its outcome as a {@link LiatirHeadlessJson} document.
 */
export type LiatirHeadlessCommand = LiatirHeadlessRequest & { cwd: string; json: boolean };

/**
 * The most commands the background Liatir runs at once. Rust refuses a larger `--parallel-runs`
 * before anything starts (`MAX_PARALLEL_RUNS` in `src-tauri/src/bridge/headless.rs`, which a test
 * keeps equal to this). The default is 1: one command at a time.
 */
export const LIATIR_PARALLEL_RUNS_MAX = 64;

/**
 * What the background Liatir's frontend takes from Rust (`lia_headless_take`): the commands that
 * arrived since it last took, each with the id it prints and finishes under, the commands whose
 * terminal went away, such as with Ctrl+C, which it stops, and every command now waiting for this
 * background Liatir to end because it comes from another environment. It never runs those, only
 * reports them; `since` is the time they arrived, in milliseconds since 1970.
 */
export interface LiatirHeadlessHostBatch {
  commands: { id: number; command: LiatirHeadlessCommand }[];
  abandoned: number[];
  deferred: { command: LiatirHeadlessCommand; since: number }[];
}

/**
 * Exit statuses, documented on the public site. A script tells a failed analysis from a command
 * it typed wrong, and both from a machine that cannot run Liatir at all.
 */
export const LIATIR_HEADLESS_EXIT = {
  /** The command did what it was asked. */
  success: 0,
  /** The run, install or import was attempted and failed. */
  failed: 1,
  /** The command line is wrong: an unknown command, flag, name or input, or a missing input. */
  usage: 2,
  /** This machine cannot run it now: not Linux, no display and no Xvfb, or Liatir already open. */
  environment: 3,
} as const;

export type LiatirHeadlessExitStatus =
  (typeof LIATIR_HEADLESS_EXIT)[keyof typeof LIATIR_HEADLESS_EXIT];

// ── `--json` ────────────────────────────────────────────────────────────────
//
// With `--json`, a command prints exactly one of these documents on standard output, whatever
// happens, and nothing else there; error messages still go to standard error. `status` is always
// the exit status. The public reference is `docs/command-line/commands.md`.

/** What a name `liatir run` takes selects. */
export type LiatirHeadlessRunnableKind =
  | "tool"
  | "ai-tool"
  | "plugin"
  | "script"
  | "external-workflow"
  | "pipeline";

export interface LiatirHeadlessRunnable {
  /** The name to give `liatir run` and `liatir help`. */
  name: string;
  label: string;
  kind: LiatirHeadlessRunnableKind;
}

export interface LiatirHeadlessModel {
  /** The name to give `liatir models install`, and the value of an AI Tool's model input. */
  name: string;
  label: string;
  installed: boolean;
}

/** One input `liatir run` takes. */
export interface LiatirHeadlessInputReport {
  /** The name to give `--input`. */
  name: string;
  label: string;
  type: import("./index").LiatirInputFieldType;
  required: boolean;
  /** The step it belongs to; absent for a pipeline variable. */
  step?: string;
  description?: string;
  /** The file types a file input accepts. */
  accept?: string[];
  /** The only values it allows. */
  choices?: string[];
}

/** A run, as its Result records it in the workspace. */
export interface LiatirHeadlessRunReport {
  /** The run's id; its Result in the app carries the same. */
  id: string;
  name: string;
  /** `done` when it succeeded; otherwise how it ended, such as `error`. */
  status: import("./execution").LiatirExecutionStatus;
  error?: string;
  /** Every step, sub-pipeline steps included. */
  steps: {
    name: string;
    status: import("./execution").LiatirExecutionStatus;
    durationMs?: number;
    error?: string;
  }[];
  /** The files the run produced, by absolute path. */
  outputs: { label: string; path: string }[];
}

/** A command that did not do what it was asked; `error` says why, as standard error does. */
export interface LiatirHeadlessFailureJson {
  status: 1 | 2 | 3;
  error: string;
}

/** `liatir run`: also when the run started and failed (status 1), since its Result exists. */
export interface LiatirHeadlessRunJson {
  status: 0 | 1;
  /** Present when the status is 1. */
  error?: string;
  workspace: string;
  run: LiatirHeadlessRunReport;
}

export interface LiatirHeadlessHelpJson {
  status: 0;
  workspace: string;
  name: string;
  label: string;
  kind: LiatirHeadlessRunnableKind;
  description?: string;
  inputs: LiatirHeadlessInputReport[];
}

export interface LiatirHeadlessListJson {
  status: 0;
  workspace: string;
  runnables: LiatirHeadlessRunnable[];
  models: LiatirHeadlessModel[];
}

export interface LiatirHeadlessModelInstallJson {
  status: 0;
  model: LiatirHeadlessModel;
  /** The model was installed before this command, which then downloaded nothing. */
  alreadyInstalled: boolean;
}

export interface LiatirHeadlessPluginImportJson {
  status: 0;
  plugin: { name: string };
}

export interface LiatirHeadlessPipelineImportJson {
  status: 0;
  workspace: string;
  pipeline: { name: string };
}

export interface LiatirHeadlessSettingsJson {
  status: 0;
  /** Every setting, after the change the command asked for. */
  settings: { parallelRuns: number };
}

/** A command the background Liatir has, as `liatir status` reports it. */
export interface LiatirHeadlessCommandReport {
  /** The command by its words and what it acts on, such as `run fastqc`; inputs are left out. */
  command: string;
  /** `running` once it has started; `waiting` before. */
  state: "running" | "waiting";
  /** When it started running, or when it arrived if it waits, as an ISO 8601 time. */
  since: string;
  /** The step a run is at. */
  step?: string;
  /**
   * What it waits for: its turn, the commands running in another workspace or from another
   * environment, or, while running, another AI Model to finish. Absent when it does not wait.
   */
  waitingFor?: "turn" | "workspace" | "environment" | "ai-model";
}

export interface LiatirHeadlessStatusJson {
  status: 0;
  /** The workspace the running commands work in; absent when none runs. */
  workspace?: string;
  /** Running ones first, then waiting ones in the order they will start. Empty when none. */
  commands: LiatirHeadlessCommandReport[];
}

/** A command of the app on this server (`remote-check`, `remote-run`) that did what it was asked. */
export interface LiatirHeadlessRemoteJson {
  status: 0;
}

/** The document `--json` prints. */
export type LiatirHeadlessJson =
  | LiatirHeadlessRunJson
  | LiatirHeadlessHelpJson
  | LiatirHeadlessListJson
  | LiatirHeadlessModelInstallJson
  | LiatirHeadlessPluginImportJson
  | LiatirHeadlessPipelineImportJson
  | LiatirHeadlessSettingsJson
  | LiatirHeadlessStatusJson
  | LiatirHeadlessRemoteJson
  | LiatirHeadlessFailureJson;
