/**
 * Pipelines running on servers (`.context/decisions/remote-runs.md`).
 *
 * The app sends a pipeline and its files to the server, starts it, asks how it goes until it ends,
 * and brings back what it made, as a Result like any other. Once started, the run no longer needs the
 * app: closed and opened again, or after a lost connection, the app asks the server again. All it
 * needs for that is the run's own record, which names the server (`executionRuns`).
 *
 * While the app follows a run, Jobs shows it, and stopping that Job stops the run.
 */
import {
  LIATIR_REMOTE_PROTOCOL,
  createLiatirRootExecutionIdentity,
  liatirExecutionMetadata,
  type LiatirExecutionRecord,
  type LiatirRemoteFile,
  type LiatirRemoteJob,
  type LiatirRemoteReport,
  type LiatirRemoteStatus,
  type LiatirRunStatus,
  type LiatirServer,
  type RunOutputFile,
} from '@liatir/core';
import { liatir } from '$lib/api';
import { finalizeExecutionResult, registerResultsInDataLibrary } from '$lib/execution/finalization';
import { readRunLog, readRunResult, runsRoot, runsRootPath } from '$lib/execution/run-storage';
import { PIPELINE_CANCELLED_MESSAGE } from '$lib/pipeline/cancellation';
import { waitForJobSettlement } from '$lib/pipeline/job-settlement';
import { executionRuns } from '$lib/stores/executionRuns.svelte';
import { jobsStore } from '$lib/stores/jobs.svelte';
import { liaPluginsStore } from '$lib/stores/lia-plugins.svelte';
import { pipelineStore } from '$lib/stores/pipeline.svelte';
import { serversStore } from '$lib/stores/servers.svelte';
import { toast } from '$lib/stores/toast.svelte';
import { workspaceStore } from '$lib/stores/workspace.svelte';
import { resolveStepEntry } from '$lib/tools/pipeline-registry';
import { LEGACY_LIA_PLUGIN_STEP_PREFIX, LIA_PLUGIN_STEP_PREFIX } from '$lib/tools/plugin-step';
import type { ToolOutput } from '$lib/types/tool-output';
import { remoteError } from './error';
import { mapStrings, outgoingPipeline, type OutgoingPipeline, type PipelineGraph } from './graph';

/** The kind of Job that follows a run on a server. Closing the app does not stop the run. */
export const SERVER_RUN_JOB_KIND = 'server-run';

const RETRY_MS = 10_000;

/** A run the app is following. `news` is the last thing to tell the user about it. */
interface Followed {
  news: string;
  /** Not started on the server yet: closing the app now ends it. */
  sending: boolean;
}

const followed = $state<Record<string, Followed>>({});

/** Thrown inside {@link follow} when the user stopped the run. */
class Stopped extends Error {}

export const serverRuns = {
  /** The last thing to tell the user about a run. */
  news(runId: string): string | undefined {
    return followed[runId]?.news;
  },

  /** How many runs would end if the app closed now. */
  get sendingCount(): number {
    return Object.values(followed).filter((run) => run.sending).length;
  },

  /** Runs `pipeline` on `server`. Throws when a step of it can only run on this computer. */
  async start(server: LiatirServer, pipeline: PipelineGraph): Promise<void> {
    const workspaceId = workspaceStore.activeId;
    if (!workspaceId) return;
    const saved = pipelineStore.savedPipelines;
    const outgoing = outgoingPipeline(pipeline, saved, {
      definition: (stepId) => resolveStepEntry(stepId)?.definition,
      plugin(stepId) {
        const prefix = [LIA_PLUGIN_STEP_PREFIX, LEGACY_LIA_PLUGIN_STEP_PREFIX].find((known) => stepId.startsWith(known));
        const plugin = prefix ? liaPluginsStore.byId(stepId.slice(prefix.length)) : null;
        return plugin && { name: plugin.name, version: plugin.version };
      },
    });
    const runId = crypto.randomUUID();
    const record = await executionRuns.begin({
      identity: createLiatirRootExecutionIdentity({
        runId,
        runKind: 'pipeline',
        workspaceId,
        pipelineId: pipeline.id,
        entityId: pipeline.id ?? 'draft-pipeline',
        server: { id: server.id, name: server.name },
      }),
      label: pipeline.name,
      resultPolicy: 'own',
      resultId: runId,
      params: { pipelineId: pipeline.id, pipelineName: pipeline.name },
    });
    void follow(record, server, outgoing);
  },

  /** Picks up the active workspace's runs that an earlier Liatir, now closed, was following. */
  async resume(): Promise<void> {
    await Promise.all([serversStore.init(), executionRuns.init()]);
    for (const record of executionRuns.active) {
      if (record.identity.server) void follow(record, serversStore.byId(record.identity.server.id));
    }
  },
};

/** Follows a run until its Result is saved; sends it first, when it comes with `outgoing`. */
async function follow(record: LiatirExecutionRecord, server: LiatirServer | null, outgoing?: OutgoingPipeline) {
  const { runId } = record.identity;
  if (followed[runId]) return;
  followed[runId] = { news: 'Getting ready.', sending: outgoing !== undefined };
  const name = record.identity.server!.name;
  let job: FollowJob | undefined;
  let end: Ending;
  try {
    if (!server) throw new Error(`${name} is no longer among the servers in Settings.`);
    job = await beginJob(record, name);
    const connection = new Connection(record, server, job);
    if (outgoing) await connection.send(outgoing);
    followed[runId].sending = false;
    end = await connection.receive();
  } catch (error) {
    end = error instanceof Stopped
      ? { status: 'cancelled', error: error.message || PIPELINE_CANCELLED_MESSAGE }
      : { status: 'error', error: remoteError(error).message };
  }
  try {
    await saveResult(record, end);
    await job?.finish(end.status === 'done');
    if (end.status === 'done') toast.success(`${record.label} finished on ${name}. Its Result is in Results.`);
    else if (end.status === 'error') toast.error(`${record.label} failed on ${name}: ${end.error}`);
  } catch (error) {
    await executionRuns.finish(runId, 'error', `Result finalization failed: ${remoteError(error).message}`).catch(() => {});
    await job?.finish(false);
  } finally {
    delete followed[runId];
  }
}

/** How a run ended. `report` is there when the server ran it to an end and its files are here. */
interface Ending {
  status: LiatirRunStatus;
  error: string | null;
  report?: LiatirRemoteReport;
}

/** The Job that shows a run, and stops it when it is stopped. */
interface FollowJob {
  id: string;
  /** Aborted when the user stops the run. */
  stopped: AbortSignal;
  say(line: string): Promise<void>;
  finish(ok: boolean): Promise<void>;
}

async function beginJob(record: LiatirExecutionRecord, serverName: string): Promise<FollowJob> {
  const api = liatir()!;
  const { runId, workspaceId } = record.identity;
  const { jobId } = await api.invoke('lia_jobs_begin_logical', {
    name: 'server-run',
    workspaceId,
    label: `${record.label} on ${serverName}`,
    kind: SERVER_RUN_JOB_KIND,
    metadata: { ...liatirExecutionMetadata(record.identity), pipelineName: record.label },
  }) as { jobId: string };
  const stop = new AbortController();
  // Stopped before an earlier Liatir closed.
  if (record.status === 'cancelling') stop.abort();
  await executionRuns.attachJob(runId, jobId);
  void waitForJobSettlement(api, jobId, { pollIntervalMs: 1000 }).then(({ entry }) => {
    if (entry.status.type === 'killed') stop.abort();
  }, () => {});
  void jobsStore.refresh();
  return {
    id: jobId,
    stopped: stop.signal,
    async say(line) {
      if (followed[runId]) followed[runId].news = line;
      // A stopped Job takes no more lines.
      await api.invoke('lia_jobs_append_logical_output', { jobId, stream: 'stdout', line }).catch(() => {});
    },
    async finish(ok) {
      await api.invoke('lia_jobs_finish_logical', { jobId, ok }).catch(() => {});
      void jobsStore.refresh();
    },
  };
}

/** One run's conversation with its server. */
class Connection {
  private readonly runId: string;

  constructor(
    private readonly record: LiatirExecutionRecord,
    private readonly server: LiatirServer,
    private readonly job: FollowJob,
  ) {
    this.runId = record.identity.runId;
  }

  private call(words: string[], input?: string): Promise<unknown> {
    return liatir()!.invoke('lia_remote_call', { server: { ...this.server }, words, input: input ?? null });
  }

  /** Sends the pipeline and its files, and starts it. */
  async send({ paths, ...pipeline }: OutgoingPipeline): Promise<void> {
    const { job, server, runId } = this;
    const files: LiatirRemoteFile[] = [];
    if (paths.length > 0) await job.say('Reading the files it needs.');
    for (const path of paths) files.push(await liatir()!.invoke('lia_remote_file', { path }) as LiatirRemoteFile);

    await job.say(`Checking that ${server.name} can run it.`);
    const remote: LiatirRemoteJob = { protocol: LIATIR_REMOTE_PROTOCOL, runId, ...pipeline, files };
    await this.call(['prepare', runId], JSON.stringify(remote));

    for (const [index, path] of paths.entries()) {
      await job.say(`Copying ${files[index].name} to ${server.name}.`);
      await this.retrying(() => liatir()!.invoke('lia_remote_put', { server: { ...server }, runId, index, path, jobId: job.id }));
    }
    if (job.stopped.aborted) throw new Stopped();
    // Never interrupted: when the answer is lost, only the server knows whether it started, and
    // `receive` asks it.
    await this.call(['start', runId]).catch((error: unknown) => {
      if (remoteError(error).kind !== 'connection') throw error;
    });
    await job.say(`Started on ${server.name}. It goes on there even if you close Liatir.`);
  }

  /** Follows the run until it ends, and brings back what it made. */
  async receive(): Promise<Ending> {
    const { job, server, runId } = this;
    let seen = 0;
    let stopping = false;
    for (;;) {
      if (job.stopped.aborted && !stopping) {
        stopping = true;
        await this.stop();
      }
      // Once it was told to stop, all that is left is to wait until it has.
      const status = await (stopping
        ? this.call(['status', runId, String(seen)]).catch(() => { throw new Stopped(); })
        : this.retrying(() => this.call(['status', runId, String(seen)]), () => undefined)
      ) as LiatirRemoteStatus | undefined;
      if (!status) continue;
      if (status.state === 'unknown') {
        if (stopping) throw new Stopped();
        throw new Error(`The run never started on ${server.name}. Run it again.`);
      }
      for (const line of status.lines) await job.say(line.trim());
      seen += status.lines.length;
      if (status.state === 'running') continue;
      if (stopping) throw new Stopped();
      if (!status.report) throw new Error(status.error ?? 'The run ended without a word.');

      await job.say(`Copying the results from ${server.name}.`);
      await liatir()!.invoke('lia_remote_fetch', { server: { ...server }, runId, dest: runsRoot(runId), jobId: job.id })
        .catch((error: unknown) => { throw job.stopped.aborted ? new Stopped() : error; });
      return { status: status.report.status, error: status.report.error, report: status.report };
    }
  }

  private async stop(): Promise<void> {
    try {
      await this.call(['stop', this.runId]);
    } catch {
      throw new Stopped(`${PIPELINE_CANCELLED_MESSAGE} ${this.server.name} could not be reached, so it may go on there.`);
    }
  }

  /**
   * Does something on the server, again and again while the server cannot be reached. When the user
   * stops the run meanwhile, it ends at once with what `onStop` gives.
   */
  private async retrying<T>(attempt: () => Promise<T>, onStop: () => T = () => { throw new Stopped(); }): Promise<T> {
    const { job, server } = this;
    if (job.stopped.aborted) return onStop();
    const stopped = new Promise<'stopped'>((resolve) => {
      job.stopped.addEventListener('abort', () => resolve('stopped'), { once: true });
    });
    for (let lost = false;;) {
      const outcome = await Promise.race([
        stopped,
        attempt().then((value) => ({ value }), (error: unknown) => ({ error: remoteError(error) })),
      ]);
      if (outcome === 'stopped') return onStop();
      if ('value' in outcome) {
        if (lost) await job.say(`Connected to ${server.name} again.`);
        return outcome.value;
      }
      // Before it started, only a connection that comes back can help. After, the run goes on
      // there whatever is wrong here, so it is never given up.
      const started = !followed[this.runId].sending;
      if (outcome.error.kind !== 'connection' && !started) throw outcome.error;
      if (!lost) await job.say(`Lost the connection to ${server.name}. Trying again until it is back.`);
      lost = true;
      if (await Promise.race([stopped, new Promise<'again'>((resolve) => setTimeout(() => resolve('again'), RETRY_MS))]) === 'stopped') {
        return onStop();
      }
    }
  }
}

/** Saves the run's Result, as a run of this computer saves it. */
async function saveResult(record: LiatirExecutionRecord, { status, error, report }: Ending): Promise<void> {
  const { runId, pipelineId } = record.identity;
  const endedAt = Date.now();
  let output: ToolOutput | null = null;
  let outputFiles: RunOutputFile[] = [];
  if (report) {
    // Its files have the same place under this computer's folder of runs as under the server's.
    const here = await runsRootPath(runId);
    const local = <T>(value: T): T => mapStrings(value, (text) => text.replaceAll(`${report.runsRoot}/`, `${here}/`));
    output = local(await readRunResult<ToolOutput>(runId));
    outputFiles = local(report.outputFiles);
    const log = await readRunLog(runId);
    if (log) await executionRuns.setLogs(runId, log);
    for (const file of outputFiles) {
      const tool = resolveStepEntry(file.producer?.id ?? '')?.definition.label ?? file.producer?.label ?? record.label;
      await registerResultsInDataLibrary([file], tool, runId);
    }
  }
  await finalizeExecutionResult(runId, status, {
    id: runId,
    tool: 'pipeline',
    label: record.label,
    inputs: [],
    params: { ...report?.params, pipelineId: pipelineId ?? null, pipelineRunId: runId },
    outputFiles,
    sideEffects: [],
    startedAt: record.startedAt,
    endedAt,
    durationMs: report?.durationMs ?? endedAt - record.startedAt,
    output,
    error,
  });
}
