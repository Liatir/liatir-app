/**
 * The command a headless Liatir was started with: `liatir run`, `liatir help` and the setup commands
 * a server needs because it has no window to click in.
 *
 * The app parses its command line in Rust (`src-tauri/src/bridge/headless.rs`), because it must
 * decide whether to open a window and provide a display before anything else starts. The pipeline
 * engine lives in the frontend, so Rust hands it the parsed command in this shape, and the frontend
 * reports back by printing lines and choosing the exit status.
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
  | { command: "pipelines-import"; file: string; workspace?: string };

/**
 * A request with the directory it was typed in, against which relative file paths resolve, and
 * whether `--json` asked for its outcome as a {@link LiatirHeadlessJson} document.
 */
export type LiatirHeadlessCommand = LiatirHeadlessRequest & { cwd: string; json: boolean };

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

/** The document `--json` prints. */
export type LiatirHeadlessJson =
  | LiatirHeadlessRunJson
  | LiatirHeadlessHelpJson
  | LiatirHeadlessListJson
  | LiatirHeadlessModelInstallJson
  | LiatirHeadlessPluginImportJson
  | LiatirHeadlessPipelineImportJson
  | LiatirHeadlessFailureJson;
