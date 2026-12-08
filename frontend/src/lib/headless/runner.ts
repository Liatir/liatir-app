/**
 * Runs the `liatir` commands handed to the background Liatir (`src-tauri/src/helpers/command_host.rs`),
 * several at once when the parallel-runs setting allows (`./queue.ts`), and finishes each with its
 * exit status.
 *
 * Every command goes through what the app already does: a run is handed to the pipeline engine as
 * Local MCP hands it a saved pipeline, with the same input contract and validation, so the command
 * line and the app cannot produce different results. A single tool becomes a one-step graph that
 * nobody saves. Rust parsed the command line and carries each command's output to its terminal.
 *
 * Each command prints text for a person and returns the same outcome as data, which `--json`
 * prints instead (`LiatirHeadlessJson` in `@liatir/core`).
 */
import type { Node } from '@xyflow/svelte';
import {
  LIATIR_EXTERNAL_WORKFLOW_STEP_PREFIX,
  LIATIR_HEADLESS_EXIT,
  LIATIR_SCRIPT_STEP_PREFIX,
  type LiatirExecutionRecord,
  type LiatirHeadlessCommand,
  type LiatirHeadlessCommandReport,
  type LiatirHeadlessHelpJson,
  type LiatirHeadlessHostBatch,
  type LiatirHeadlessJson,
  type LiatirHeadlessListJson,
  type LiatirHeadlessModelInstallJson,
  type LiatirHeadlessPipelineImportJson,
  type LiatirHeadlessPluginImportJson,
  type LiatirHeadlessRemoteJson,
  type LiatirHeadlessRunJson,
  type LiatirHeadlessRunnable,
  type LiatirHeadlessRunnableKind,
  type LiatirHeadlessRunReport,
  type LiatirHeadlessSettingsJson,
  type LiatirHeadlessStatusJson,
  type LiatirMcpPipelineInputDescriptor,
  type LiatirMcpPipelineInputs,
  type LiatirRemoteJob,
  type LiatirRemotePlugin,
  type LiatirRemoteReport,
  type LiatirStepDefinition,
} from '@liatir/core';
import { aiModelTurns } from '$lib/ai/model-turns';
import { liatir } from '$lib/api';
import { reconcileExecutionResults } from '$lib/execution/finalization';
import { runsRootPath } from '$lib/execution/run-storage';
import {
  mcpPipelineInputSchema,
  resolveMcpPipelineInputs,
  type ResolvedMcpPipelineInputs,
} from '$lib/mcp/pipeline-inputs';
import { incomingPipelines, missingOnServer } from '$lib/remote/graph';
import { filesElsewhere } from '$lib/remote/report';
import { allStepDefinitions, resolveStepEntry } from '$lib/tools/pipeline-registry';
import { LIA_PLUGIN_STEP_PREFIX, pluginStepId } from '$lib/tools/plugin-step';
import { aiModelsStore } from '$lib/stores/aiModels.svelte';
import { analysisRuns } from '$lib/stores/analysisRuns.svelte';
import { dataFiles } from '$lib/stores/dataFiles.svelte';
import { executionRuns } from '$lib/stores/executionRuns.svelte';
import { externalWorkflowsStore } from '$lib/stores/externalWorkflows.svelte';
import { liaPluginsStore } from '$lib/stores/lia-plugins.svelte';
import { pipelineStore } from '$lib/stores/pipeline.svelte';
import { pythonScripts } from '$lib/stores/python-scripts.svelte';
import { settingsStore } from '$lib/stores/settings.svelte';
import { workspaceStore } from '$lib/stores/workspace.svelte';
import {
  describeInputs,
  findByName,
  inputReports,
  parseInputs,
  resolvePath,
  UsageError,
  type Named,
} from './inputs';
import { decide, workspaceKey, type QueuedCommand, type Wait } from './queue';
import { describeCommand, quote, statusText } from './status';

/** Rust's notice that commands arrived or went away (`CHANGED_EVENT` in `command_host.rs`). */
const CHANGED_EVENT = 'headless:changed';

/** One command's terminal. */
interface Terminal {
  /** Prints a line, on standard error when `error`. */
  print(text: string, error?: boolean): Promise<void>;
  /**
   * Prints for the person at the terminal: progress, and the outcome in words. With `--json`,
   * standard output holds the JSON document alone, so this prints nothing.
   */
  say(text: string): Promise<void>;
}

function terminal(id: number, json: boolean): Terminal {
  const print = (text: string, error = false) =>
    liatir()!.invoke('lia_headless_print', { id, text: `${text}\n`, error }).then(() => {});
  return { print, say: (text) => (json ? Promise.resolve() : print(text)) };
}

/** A command, from its arrival until it finishes. */
interface Job extends QueuedCommand {
  command: LiatirHeadlessCommand;
  terminal: Terminal;
  /** Aborted when the command's terminal goes away, as with Ctrl+C: its run stops. */
  stop: AbortController;
  /** When it arrived; once it runs, when it started. */
  since: number;
  /** Why it waits, once its terminal was told. */
  wait?: Wait['reason'];
  /** The run it started. */
  runId?: string;
  /** It works in the open workspace; see {@link openWorkspace}. */
  inWorkspace: boolean;
}

/** Commands that take no place in the queue: they only read, or change a setting. */
const TAKE_NO_PLACE = new Set<LiatirHeadlessCommand['command']>(['list', 'help', 'settings', 'status', 'remote-check']);

const queue: Job[] = [];
const running = new Map<number, Job>();
/** Commands from another environment, which wait for this background Liatir to end. */
let deferred: LiatirHeadlessHostBatch['deferred'] = [];
/** The workspace commands run in, as `workspaceKey` gives it, once those started have opened theirs. */
let open: string | null = null;

/**
 * Makes this hidden window serve the commands handed to the background Liatir. Returns `false` in
 * the app, which serves none.
 */
export async function serveHeadlessCommands(): Promise<boolean> {
  const api = liatir();
  if (!api) return false;
  const first = await take();
  if (!first) return false;
  await Promise.all([settingsStore.init(), workspaceStore.init()]);
  open = workspaceStore.active ? workspaceKey(workspaceStore.active.name) : null;
  await api.desktop.events.on(CHANGED_EVENT, () => { void takeAndSchedule(); });
  accept(first);
  // What arrived before this window listened.
  await takeAndSchedule();
  return true;
}

async function take(): Promise<LiatirHeadlessHostBatch | null> {
  return await liatir()!.invoke('lia_headless_take') as LiatirHeadlessHostBatch | null;
}

async function takeAndSchedule(): Promise<void> {
  const batch = await take();
  if (batch) accept(batch);
}

function accept(batch: LiatirHeadlessHostBatch): void {
  deferred = batch.deferred;
  for (const { id, command } of batch.commands) {
    queue.push({
      id,
      command,
      takesPlace: !TAKE_NO_PLACE.has(command.command),
      workspace: 'workspace' in command && command.workspace !== undefined ? workspaceKey(command.workspace) : null,
      terminal: terminal(id, command.json),
      stop: new AbortController(),
      since: Date.now(),
      inWorkspace: false,
    });
  }
  for (const id of batch.abandoned) {
    const index = queue.findIndex((job) => job.id === id);
    if (index >= 0) {
      // Nobody reads the status of a command whose terminal went away.
      void finish(queue.splice(index, 1)[0], LIATIR_HEADLESS_EXIT.failed);
    } else {
      running.get(id)?.stop.abort(new Error('The command was stopped.'));
    }
  }
  schedule();
}

/** Starts the commands whose turn has come, and tells the others, once, why they wait. */
function schedule(): void {
  const decision = decide(queue, [...running.values()], open, settingsStore.parallelRuns);
  open = decision.open;
  const started = decision.start.map((id) => queue.splice(queue.findIndex((job) => job.id === id), 1)[0]);
  for (const job of started) {
    running.set(job.id, job);
    job.since = Date.now();
  }
  for (const [id, wait] of decision.waits) {
    const job = queue.find((candidate) => candidate.id === id)!;
    const told = job.wait !== undefined;
    job.wait = wait.reason;
    if (told) continue;
    void job.terminal.say(wait.reason === 'turn'
      ? `Waiting for its turn: ${wait.ahead} command${wait.ahead === 1 ? '' : 's'} ahead of it.`
      : `Waiting for the commands in the workspace "${workspaceName(open)}" to finish.`);
  }
  // Last, so that a `status` among them sees every command settled in its place.
  for (const job of started) void start(job);
}

function workspaceName(key: string | null): string {
  return workspaceStore.workspaces.find((workspace) => workspaceKey(workspace.name) === key)?.name ?? key ?? '';
}

async function start(job: Job): Promise<void> {
  let outcome: LiatirHeadlessJson;
  try {
    outcome = await execute(job);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await job.terminal.print(`liatir: ${message}`, true);
    outcome = {
      status: error instanceof UsageError ? LIATIR_HEADLESS_EXIT.usage : LIATIR_HEADLESS_EXIT.failed,
      error: message,
    };
  }
  if (job.command.json) await job.terminal.print(JSON.stringify(outcome, null, 2));
  running.delete(job.id);
  if (job.inWorkspace) inWorkspace -= 1;
  // With nothing running, the open workspace is the store's, even after a command failed to open its own.
  if (running.size === 0) open = workspaceStore.active ? workspaceKey(workspaceStore.active.name) : null;
  schedule();
  await finish(job, outcome.status);
}

/** Ends the command with its exit status. After the last one, the background Liatir ends. */
async function finish(job: Job, status: number): Promise<void> {
  await liatir()!.invoke('lia_headless_finish', { id: job.id, status });
}

async function execute(job: Job): Promise<LiatirHeadlessJson> {
  const { command } = job;
  switch (command.command) {
    case 'run': return run(command, job);
    case 'help': return help(command, job);
    case 'list': return list(command, job);
    case 'models-install': return installModel(command.name, job.terminal);
    case 'plugins-import': return importPlugin(resolvePath(command.cwd, command.file), job.terminal);
    case 'pipelines-import': return importPipeline(command, resolvePath(command.cwd, command.file), job);
    case 'settings': return settings(command, job.terminal);
    case 'status': return status(job);
    case 'remote-check': return remoteCheck(await readRemoteJob(command.job));
    case 'remote-run': return remoteRun(command, job);
  }
}

/** Commands opening their workspace, one after another; see {@link openWorkspace}. */
let opening: Promise<unknown> = Promise.resolve();
/** Commands working in the open workspace. Opening another would cancel their runs. */
let inWorkspace = 0;
/** The workspace whose leftover runs were settled when it was last opened. */
let settledWorkspace: string | null = null;

/**
 * Opens the workspace a command names, creating it, or else the one opened last. Returns its name.
 *
 * One command at a time: a command that opens another workspace has opened it before the next one
 * looks which is open. The queue starts such a command only when nothing runs; the check here
 * makes sure a run in progress is never cancelled by a switch anyway.
 */
function openWorkspace(name: string | undefined, job: Job): Promise<string> {
  const opened = opening.then(() => openNow(name, job));
  opening = opened.catch(() => {});
  return opened;
}

async function openNow(name: string | undefined, job: Job): Promise<string> {
  await workspaceStore.init();
  let target = name === undefined
    ? workspaceStore.active
    : workspaceStore.workspaces.find((w) => workspaceKey(w.name) === workspaceKey(name)) ?? null;
  if (!target && name !== undefined) {
    if (inWorkspace > 0) throw busyInAnotherWorkspace();
    target = await workspaceStore.create(name);
    await job.terminal.say(`Created the workspace "${target.name}".`);
  }
  if (!target) {
    throw new UsageError('No workspace has been opened in Liatir yet. Choose one with --workspace <name>.');
  }
  if (target.id !== workspaceStore.activeId) {
    if (inWorkspace > 0) throw busyInAnotherWorkspace();
    if (!(await workspaceStore.switchTo(target.id))) {
      throw new Error(`Could not open the workspace "${target.name}".`);
    }
  }
  if (settledWorkspace !== target.id) {
    // As at the app's startup: a run an earlier Liatir left unsettled, such as one that was killed,
    // is settled before new work starts. Only when the workspace opens, before any command works in
    // it: settling beside a run in progress could record that run's Result twice.
    await executionRuns.init();
    await reconcileExecutionResults();
    settledWorkspace = target.id;
  }
  await Promise.all([
    pipelineStore.init(),
    dataFiles.init(),
    aiModelsStore.init(),
    liaPluginsStore.init(),
    pythonScripts.init(),
    externalWorkflowsStore.init(),
  ]);
  job.inWorkspace = true;
  inWorkspace += 1;
  return target.name;
}

function busyInAnotherWorkspace(): Error {
  return new Error(`Liatir is running commands in the workspace "${workspaceStore.active?.name}". Run this one when they finish.`);
}

type StepKind = Exclude<LiatirHeadlessRunnableKind, 'pipeline'>;

type Runnable =
  | { kind: StepKind; definition: LiatirStepDefinition }
  | { kind: 'pipeline'; id: string; name: string };

/** How `liatir list` heads each kind, in the order it lists them. */
const GROUPS: Record<LiatirHeadlessRunnableKind, string> = {
  tool: 'Tools',
  'ai-tool': 'AI Tools',
  plugin: 'Plugins',
  script: 'Scripts',
  'external-workflow': 'External Workflows',
  pipeline: 'Pipelines',
};

/** A kind in the singular, as `liatir help` names it: `Tool`, `AI Tool`, `Pipeline`. */
function kindLabel(kind: LiatirHeadlessRunnableKind): string {
  return GROUPS[kind].replace(/s$/, '');
}

function stepKind(definition: LiatirStepDefinition): StepKind {
  if (definition.id.startsWith(LIA_PLUGIN_STEP_PREFIX)) return 'plugin';
  if (definition.id.startsWith(LIATIR_SCRIPT_STEP_PREFIX)) return 'script';
  if (definition.id.startsWith(LIATIR_EXTERNAL_WORKFLOW_STEP_PREFIX)) return 'external-workflow';
  if (definition.type === 'ai-tool') return 'ai-tool';
  return 'tool';
}

/** The name to type: built-in tools by their id, such as `fastqc`; what a user made, by its own name. */
function runnableName(target: Runnable): string {
  if (target.kind === 'pipeline') return target.name;
  return target.kind === 'tool' || target.kind === 'ai-tool' ? target.definition.id : target.definition.label;
}

function runnables(): Named<Runnable>[] {
  const steps = allStepDefinitions().map((definition): Named<Runnable> => {
    const kind = stepKind(definition);
    const bareId = definition.id.slice(definition.id.indexOf(':') + 1);
    return {
      names: [definition.id, bareId, definition.label],
      description: `${kindLabel(kind).toLowerCase()} ${definition.label}`,
      value: { kind, definition },
    };
  });
  const pipelines = pipelineStore.savedPipelines.map((saved): Named<Runnable> => ({
    names: [saved.name],
    description: `pipeline ${saved.name}`,
    value: { kind: 'pipeline', id: saved.id, name: saved.name },
  }));
  return [...steps, ...pipelines];
}

/**
 * How a command's run is kept apart from the others. Its own state lets the same pipeline, or two
 * tools, run at once; the signal stops it when the command's terminal goes away.
 */
interface RunKeeping {
  runtimeKey: string;
  signal: AbortSignal;
}

/** A run, the same whether it is a single tool or a saved pipeline. */
interface RunPlan {
  label: string;
  graph: { id: string; name: string; nodes: Node[] };
  /** The inputs it leaves open, as Local MCP describes them. */
  schema: LiatirMcpPipelineInputDescriptor[];
  start(
    runId: string,
    supplied: LiatirMcpPipelineInputs,
    resolved: ResolvedMcpPipelineInputs,
    keeping: RunKeeping,
  ): Promise<LiatirExecutionRecord | null>;
}

/** A single tool runs as a one-step graph that nobody saves. */
function stepPlan(definition: LiatirStepDefinition): RunPlan {
  const node = {
    id: 'step',
    type: 'tool',
    position: { x: 0, y: 0 },
    data: { stepId: definition.id, inputs: {} },
  } as Node;
  const graph = { id: `cli:${definition.id}`, name: definition.label, nodes: [node] };
  return {
    label: definition.label,
    graph,
    schema: mcpPipelineInputSchema(graph, [], aiModelsStore.runnableModels),
    start: (runId, _supplied, resolved, keeping) => pipelineStore.run([node], [], {
      pipelineId: null,
      pipelineName: definition.label,
      runId,
      initiator: { kind: 'cli' },
      mcpInputs: resolved,
      ...keeping,
    }),
  };
}

function pipelinePlan(id: string): RunPlan {
  const saved = pipelineStore.savedPipelines.find((candidate) => candidate.id === id)!;
  const schema = mcpPipelineInputSchema(saved, pipelineStore.savedPipelines, aiModelsStore.runnableModels);
  return {
    label: saved.name,
    graph: saved,
    schema,
    start: (runId, supplied, _resolved, keeping) =>
      pipelineStore.runSavedPipeline(saved.id, String(saved.updatedAt), runId, { kind: 'cli' }, schema, supplied, keeping),
  };
}

function plan(target: Runnable): RunPlan {
  return target.kind === 'pipeline' ? pipelinePlan(target.id) : stepPlan(target.definition);
}

async function run(command: Extract<LiatirHeadlessCommand, { command: 'run' }>, job: Job): Promise<LiatirHeadlessRunJson> {
  const workspace = await openWorkspace(command.workspace, job);
  const target = plan(findByName(runnables(), command.name, 'liatir list'));
  const parsed = parseInputs(target.schema, command.inputs, command.cwd);

  // File inputs become Data of the workspace, as a file the user adds in the app does.
  const supplied: LiatirMcpPipelineInputs = { ...parsed.values };
  for (const [id, path] of parsed.files) {
    await requireFile(path);
    await dataFiles.add(path);
    supplied[id] = { artifactId: dataFiles.files.find((file) => file.path === path)!.id };
  }

  // Checked before anything starts, so a missing or wrong input is a usage error, not a failed run.
  let resolved: ResolvedMcpPipelineInputs;
  try {
    resolved = resolveMcpPipelineInputs(
      target.graph, pipelineStore.savedPipelines, target.schema, supplied, dataFiles.files, aiModelsStore.runnableModels,
    );
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }

  await job.terminal.say(`Running ${target.label} in the workspace "${workspace}".`);
  const execution = await watchedRun(target.label, crypto.randomUUID(), job, (runId, keeping) =>
    target.start(runId, supplied, resolved, keeping));
  return report(execution, workspace, job.terminal);
}

/** Runs `start` as the command's run, printing its progress, and returns how it ended. */
async function watchedRun(
  label: string,
  runId: string,
  job: Job,
  start: (runId: string, keeping: RunKeeping) => Promise<LiatirExecutionRecord | null>,
): Promise<LiatirExecutionRecord> {
  // Stopped while it got ready: there is no run to record.
  if (job.stop.signal.aborted) throw new Error('The command was stopped.');
  job.runId = runId;
  const progress = watchProgress(runId, job.terminal);
  let execution: LiatirExecutionRecord | null;
  try {
    execution = await start(runId, { runtimeKey: `cli:${runId}`, signal: job.stop.signal });
  } finally {
    await progress.stop();
  }
  if (!execution) throw new Error(`${label} could not start.`);
  return execution;
}

async function readRemoteJob(path: string): Promise<LiatirRemoteJob> {
  return JSON.parse(await liatir()!.invoke('lia_read_file_text', { path }) as string) as LiatirRemoteJob;
}

/** The step of this server's copy of a Plugin. */
function remotePluginStep({ name, version }: LiatirRemotePlugin): string | undefined {
  const plugin = liaPluginsStore.plugins.find((candidate) => candidate.name === name && candidate.version === version);
  return plugin && pluginStepId(plugin.id);
}

/** Refuses a pipeline the app wants to send when this server lacks something it needs. */
async function remoteCheck(remote: LiatirRemoteJob): Promise<LiatirHeadlessRemoteJson> {
  await Promise.all([aiModelsStore.init(), liaPluginsStore.init()]);
  const missing = missingOnServer(remote, {
    definition: (stepId) => resolveStepEntry(stepId)?.definition,
    pluginStep: remotePluginStep,
    models: aiModelsStore.runnableModels,
  });
  if (missing.length > 0) throw new UsageError(`The server does not have ${missing.join(', ')}.`);
  return { status: LIATIR_HEADLESS_EXIT.success };
}

/** Runs a pipeline the app sent, and writes the report the app makes its Result from. */
async function remoteRun(
  command: Extract<LiatirHeadlessCommand, { command: 'remote-run' }>,
  job: Job,
): Promise<LiatirHeadlessRemoteJson> {
  await openWorkspace(command.workspace, job);
  const remote = await readRemoteJob(command.job);
  await remoteCheck(remote);
  const { pipeline, pipelines } = incomingPipelines(remote, command.files, remotePluginStep);
  const execution = await watchedRun(pipeline.name, remote.runId, job, (runId, keeping) =>
    pipelineStore.run(pipeline.nodes, pipeline.edges, {
      pipelineId: pipeline.id,
      pipelineName: pipeline.name,
      pipelines: pipelines.map((sub) => ({ ...sub, updatedAt: 0 })),
      runId,
      initiator: { kind: 'cli' },
      ...keeping,
    }));

  await analysisRuns.init();
  const result = analysisRuns.runs.find((candidate) => candidate.id === remote.runId);
  if (!result) throw new Error(`${pipeline.name} left no Result.`);
  const runsRoot = await runsRootPath(remote.runId);
  const outputFiles = result.outputFiles ?? [];
  const remoteReport: LiatirRemoteReport = {
    status: result.status,
    error: result.error,
    durationMs: result.durationMs,
    params: result.params,
    outputFiles,
    runsRoot,
    runIds: [remote.runId, ...steps(remote.runId).map((step) => step.identity.runId)],
    elsewhere: filesElsewhere(outputFiles, runsRoot, remote.runId),
  };
  await liatir()!.invoke('lia_write_file_path', { path: command.report, content: JSON.stringify(remoteReport) });
  if (execution.status !== 'done') throw new Error(execution.error ?? `The run ended ${execution.status}.`);
  return { status: LIATIR_HEADLESS_EXIT.success };
}

/** Every step of a run, sub-pipeline steps included: the engine records each as a child run. */
function steps(runId: string): LiatirExecutionRecord[] {
  return executionRuns.childrenOf(runId).flatMap((child) => [child, ...steps(child.identity.runId)]);
}

const TERMINAL_STATUSES = new Set(['done', 'error', 'cancelled', 'interrupted']);

/**
 * Prints each step as it starts, waits for another AI Model, and ends. Reading the engine's records of the steps shows
 * progress without the engine knowing it is watched.
 */
function watchProgress(rootRunId: string, terminal: Terminal) {
  const printed = new Set<string>();
  let printing = Promise.resolve();
  const printOnce = (record: LiatirExecutionRecord, state: string, details = '') => {
    const key = `${record.identity.runId} ${state}`;
    if (printed.has(key)) return;
    printed.add(key);
    printing = printing.then(() => terminal.say(`  ${record.label}: ${state}${details}`));
  };
  const check = () => {
    for (const record of steps(rootRunId)) {
      if (record.status === 'running') {
        printOnce(record, 'started');
        if (aiModelTurns.waiting(record.identity.runId)) printOnce(record, 'waiting for another AI Model to finish');
      } else if (TERMINAL_STATUSES.has(record.status)) {
        printOnce(
          record,
          record.status,
          (record.endedAt ? ` after ${seconds(record.endedAt - record.startedAt)}` : '')
            + (record.error ? `: ${record.error}` : ''),
        );
      }
    }
  };
  const timer = setInterval(check, 500);
  return {
    async stop() {
      clearInterval(timer);
      check();
      await printing;
    },
  };
}

function seconds(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

async function report(execution: LiatirExecutionRecord, workspace: string, terminal: Terminal): Promise<LiatirHeadlessRunJson> {
  const runId = execution.identity.runId;
  await analysisRuns.init();
  const result = analysisRuns.runs.find((candidate) => candidate.id === runId);
  const run: LiatirHeadlessRunReport = {
    id: runId,
    name: execution.label,
    status: execution.status,
    ...(execution.error ? { error: execution.error } : {}),
    steps: steps(runId).map((step) => ({
      name: step.label,
      status: step.status,
      ...(step.endedAt ? { durationMs: step.endedAt - step.startedAt } : {}),
      ...(step.error ? { error: step.error } : {}),
    })),
    outputs: (result?.outputFiles ?? []).map(({ label, path }) => ({ label, path })),
  };
  for (const file of run.outputs) await terminal.say(`  ${file.label}: ${file.path}`);
  if (execution.status === 'done') {
    await terminal.say(`Done. The Result is in Liatir's Results, run ${runId}.`);
    return { status: LIATIR_HEADLESS_EXIT.success, workspace, run };
  }
  const error = `the run ended ${execution.status}${execution.error ? `: ${execution.error}` : '.'}`;
  await terminal.print(`liatir: ${error}`, true);
  return { status: LIATIR_HEADLESS_EXIT.failed, error, workspace, run };
}

async function help(command: Extract<LiatirHeadlessCommand, { command: 'help' }>, job: Job): Promise<LiatirHeadlessHelpJson> {
  const workspace = await openWorkspace(command.workspace, job);
  const target = findByName(runnables(), command.name, 'liatir list');
  const { label, schema } = plan(target);
  const name = runnableName(target);
  const description = target.kind === 'pipeline' ? undefined : target.definition.description;
  const inputs = inputReports(schema);
  await job.terminal.say([
    `${label} (${kindLabel(target.kind)})`,
    ...(description ? [description] : []),
    '',
    'Inputs:',
    ...describeInputs(inputs),
    '',
    `Run it with: liatir run ${quote(name)}${inputs.length > 0 ? ' --input <name>=<value>' : ''}`,
  ].join('\n'));
  return {
    status: LIATIR_HEADLESS_EXIT.success,
    workspace,
    name,
    label,
    kind: target.kind,
    ...(description ? { description } : {}),
    inputs,
  };
}

async function list(command: Extract<LiatirHeadlessCommand, { command: 'list' }>, job: Job): Promise<LiatirHeadlessListJson> {
  const workspace = await openWorkspace(command.workspace, job);
  const items = runnables().map(({ value }): LiatirHeadlessRunnable => ({
    name: runnableName(value),
    label: value.kind === 'pipeline' ? value.name : value.definition.label,
    kind: value.kind,
  }));
  const models = aiModelsStore.models.map((model) => ({
    name: model.id,
    label: model.name,
    installed: model.status === 'installed',
  }));
  const sections: [string, string[][]][] = [
    ...Object.entries(GROUPS).map(([kind, group]): [string, string[][]] => [
      group,
      items.filter((item) => item.kind === kind).map((item) => [quote(item.name), item.kind === 'pipeline' ? '' : item.label]),
    ]),
    ['AI Models', models.map((model) => [quote(model.name), `${model.label}${model.installed ? ' (installed)' : ''}`])],
  ];
  const lines = [`Workspace: ${workspace}`];
  for (const [group, rows] of sections) {
    if (rows.length === 0) continue;
    const width = Math.max(...rows.map(([name]) => name.length));
    lines.push('', `${group}:`, ...rows.map(([name, about]) => `  ${name.padEnd(width)}  ${about}`.trimEnd()));
  }
  await job.terminal.say(lines.join('\n'));
  return { status: LIATIR_HEADLESS_EXIT.success, workspace, runnables: items, models };
}

async function installModel(name: string, terminal: Terminal): Promise<LiatirHeadlessModelInstallJson> {
  await aiModelsStore.init();
  const model = findByName(aiModelsStore.models.map((candidate) => ({
    names: [candidate.id, candidate.name],
    description: `AI Model ${candidate.name}`,
    value: candidate,
  })), name, 'liatir list');
  const installed = { name: model.id, label: model.name, installed: true };
  if (model.status === 'installed') {
    await terminal.say(`${model.name} is already installed.`);
    return { status: LIATIR_HEADLESS_EXIT.success, model: installed, alreadyInstalled: true };
  }
  await terminal.say(`Installing ${model.name}.`);
  let lastTenth = -1;
  await aiModelsStore.installRuntimeBoxModel(model.id, (progress) => {
    if (!progress.bytesTotal) return;
    const tenth = Math.floor((10 * progress.bytesDownloaded) / progress.bytesTotal);
    if (tenth === lastTenth) return;
    lastTenth = tenth;
    void terminal.say(`  ${tenth * 10}% of ${(progress.bytesTotal / 1e9).toFixed(1)} GB`);
  });
  await terminal.say(`Installed ${model.name}.`);
  return { status: LIATIR_HEADLESS_EXIT.success, model: installed, alreadyInstalled: false };
}

/** A path given on the command line that is not a file is a usage error, found before anything starts. */
async function requireFile(path: string): Promise<void> {
  try {
    await liatir()!.invoke('lia_file_size', { path });
  } catch {
    throw new UsageError(`File not found: ${path}`);
  }
}

async function importPlugin(path: string, terminal: Terminal): Promise<LiatirHeadlessPluginImportJson> {
  await requireFile(path);
  await liaPluginsStore.init();
  const plugin = await liaPluginsStore.importFromPath(path);
  await terminal.say(`Imported the Plugin ${plugin.name}.`);
  return { status: LIATIR_HEADLESS_EXIT.success, plugin: { name: plugin.name } };
}

async function importPipeline(
  command: Extract<LiatirHeadlessCommand, { command: 'pipelines-import' }>,
  path: string,
  job: Job,
): Promise<LiatirHeadlessPipelineImportJson> {
  await requireFile(path);
  const workspace = await openWorkspace(command.workspace, job);
  const json = await liatir()!.invoke('lia_read_file_text', { path }) as string;
  const pipeline = pipelineStore.importFromJson(json);
  if (!pipeline) throw new UsageError(`${path} is not a pipeline exported from Liatir.`);
  await pipelineStore.addImported(pipeline);
  await job.terminal.say(`Imported the pipeline "${pipeline.name}" into the workspace "${workspace}".`);
  return { status: LIATIR_HEADLESS_EXIT.success, workspace, pipeline: { name: pipeline.name } };
}

async function settings(
  command: Extract<LiatirHeadlessCommand, { command: 'settings' }>,
  terminal: Terminal,
): Promise<LiatirHeadlessSettingsJson> {
  await settingsStore.init();
  if (command.parallelRuns !== undefined) {
    // Takes effect for the commands waiting now: the queue reads it each time it decides.
    await settingsStore.setParallelRuns(command.parallelRuns);
    await terminal.say(`Set parallel-runs to ${command.parallelRuns}.`);
  }
  const parallelRuns = settingsStore.parallelRuns;
  await terminal.say([
    'Settings:',
    `  parallel-runs  ${parallelRuns}  How many commands run at once. AI Models always run one at a time.`,
  ].join('\n'));
  return { status: LIATIR_HEADLESS_EXIT.success, settings: { parallelRuns } };
}

/** What this background Liatir is doing, the asking command aside. */
async function status(self: Job): Promise<LiatirHeadlessStatusJson> {
  const iso = (ms: number) => new Date(ms).toISOString();
  const commands: LiatirHeadlessCommandReport[] = [
    ...[...running.values()].filter((job) => job !== self).map((job): LiatirHeadlessCommandReport => {
      // The innermost step running: a sub-pipeline's own step rather than the sub-pipeline.
      const step = job.runId ? steps(job.runId).filter((record) => record.status === 'running').at(-1) : undefined;
      return {
        command: describeCommand(job.command),
        state: 'running',
        since: iso(job.since),
        ...(step ? { step: step.label } : {}),
        ...(step && aiModelTurns.waiting(step.identity.runId) ? { waitingFor: 'ai-model' as const } : {}),
      };
    }),
    ...queue.map((job): LiatirHeadlessCommandReport => ({
      command: describeCommand(job.command),
      state: 'waiting',
      since: iso(job.since),
      waitingFor: job.wait,
    })),
    ...deferred.map(({ command, since }): LiatirHeadlessCommandReport => ({
      command: describeCommand(command),
      state: 'waiting',
      since: iso(since),
      waitingFor: 'environment',
    })),
  ];
  const workspace = inWorkspace > 0 ? workspaceStore.active?.name : undefined;
  const report: LiatirHeadlessStatusJson = {
    status: LIATIR_HEADLESS_EXIT.success,
    ...(workspace === undefined ? {} : { workspace }),
    commands,
  };
  await self.terminal.say(statusText(report, Date.now()));
  return report;
}
