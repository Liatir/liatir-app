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

/** A request with the directory it was typed in, against which relative file paths resolve. */
export type LiatirHeadlessCommand = LiatirHeadlessRequest & { cwd: string };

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
