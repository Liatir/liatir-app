/**
 * Pipelines the app runs on a server: what its two halves say to each other.
 *
 * The app reaches the server over SSH and runs `liatir --remote` commands there. Rust carries them
 * (`src-tauri/src/bridge/remote.rs` in the app, `src-tauri/src/helpers/remote_server.rs` on the
 * server); the frontend of the app owns the run (`frontend/src/lib/remote/`), and the one on the
 * server executes it (`frontend/src/lib/headless/runner.ts`).
 */

/**
 * Changes when an app and a server of different versions can no longer understand each other.
 * `PROTOCOL` in `src-tauri/src/bridge/remote.rs`, which a test keeps equal to this.
 */
export const LIATIR_REMOTE_PROTOCOL = 1;

/** A Linux computer the app can run pipelines on. */
export interface LiatirServer {
  id: string;
  /** What the user calls it. */
  name: string;
  host: string;
  /** Absent for the usual port of SSH. */
  port?: number;
  /** The user to sign in as. */
  user: string;
}

/** How a `lia_remote_*` command fails. */
export interface LiatirRemoteError {
  /**
   * `password`: the server lets Liatir in with none of its keys, or not with the password given.
   * `connection`: it could not be reached, or the connection was lost, so the same may work later.
   * `failed`: anything else.
   */
  kind: "password" | "connection" | "failed";
  message: string;
}

/** A file a run needs, which the server keeps under the SHA-256 of its contents. */
export interface LiatirRemoteFile {
  name: string;
  size: number;
  sha256: string;
}

/** A pipeline as it is sent, with its graph as the pipeline editor saves it. */
export interface LiatirRemotePipeline {
  /** `null` for one that was never saved. */
  id: string | null;
  name: string;
  nodes: import("./index").JsonValue[];
  edges: import("./index").JsonValue[];
}

/**
 * A Plugin a pipeline uses. Every computer gives its Plugins ids of its own, so the server finds its
 * copy by name and version.
 */
export interface LiatirRemotePlugin {
  /** The step's id in the job's graphs. */
  stepId: string;
  name: string;
  version: string;
}

/** In the graph of a job, `liatir-file:<n>` stands for the n-th of its files, counted from 0. */
export const LIATIR_REMOTE_FILE_PREFIX = "liatir-file:";

/** What the server is asked to run. */
export interface LiatirRemoteJob {
  protocol: number;
  runId: string;
  pipeline: LiatirRemotePipeline;
  /** The saved pipelines its sub-pipeline steps run. */
  pipelines: LiatirRemotePipeline[];
  plugins: LiatirRemotePlugin[];
  files: LiatirRemoteFile[];
}

/** How a run went, written by the server when it ends. */
export interface LiatirRemoteReport {
  status: import("./index").LiatirRunStatus;
  error: string | null;
  durationMs: number;
  params: Record<string, unknown>;
  outputFiles: import("./index").LiatirFileArtifact[];
  /** The folder on the server that holds the folders of the runs. */
  runsRoot: string;
  /** The run and its steps, each with a folder there when it wrote something. */
  runIds: string[];
  /** Output files in none of those folders, such as a Plugin's: `as` is where the app puts them in its own. */
  elsewhere: { path: string; as: string }[];
}

/** How a run is doing on the server; `lines` are the ones it printed since the app last asked. */
export type LiatirRemoteStatus =
  /** The server never started it. */
  | { state: "unknown" }
  | { state: "running"; lines: string[] }
  /** Without a report, the run ended before it could write one, and `error` says why. */
  | { state: "ended"; lines: string[]; report: LiatirRemoteReport | null; error: string | null };
