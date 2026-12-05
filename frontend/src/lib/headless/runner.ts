/**
 * Runs the command a headless Liatir was started with (`liatir run` and the rest), then ends the
 * process with its exit status.
 *
 * Every command goes through what the app already does: a run is handed to the pipeline engine as
 * Local MCP hands it a saved pipeline, with the same input contract and validation, so the command
 * line and the app cannot produce different results. A single tool becomes a one-step graph that
 * nobody saves. Rust parsed the command line and provides the terminal; see
 * `src-tauri/src/bridge/headless.rs`.
 */
import type { Node } from '@xyflow/svelte';
import {
  LIATIR_EXTERNAL_WORKFLOW_STEP_PREFIX,
  LIATIR_HEADLESS_EXIT,
  LIATIR_SCRIPT_STEP_PREFIX,
  type LiatirExecutionRecord,
  type LiatirHeadlessCommand,
  type LiatirHeadlessExitStatus,
  type LiatirMcpPipelineInputDescriptor,
  type LiatirMcpPipelineInputs,
  type LiatirStepDefinition,
} from '@liatir/core';
import { liatir } from '$lib/api';
import { reconcileExecutionResults } from '$lib/execution/finalization';
import {
  mcpPipelineInputSchema,
  resolveMcpPipelineInputs,
  type ResolvedMcpPipelineInputs,
} from '$lib/mcp/pipeline-inputs';
import { allStepDefinitions } from '$lib/tools/pipeline-registry';
import { LIA_PLUGIN_STEP_PREFIX } from '$lib/tools/plugin-step';
import { aiModelsStore } from '$lib/stores/aiModels.svelte';
import { analysisRuns } from '$lib/stores/analysisRuns.svelte';
import { dataFiles } from '$lib/stores/dataFiles.svelte';
import { executionRuns } from '$lib/stores/executionRuns.svelte';
import { externalWorkflowsStore } from '$lib/stores/externalWorkflows.svelte';
import { liaPluginsStore } from '$lib/stores/lia-plugins.svelte';
import { pipelineStore } from '$lib/stores/pipeline.svelte';
import { pythonScripts } from '$lib/stores/python-scripts.svelte';
import { workspaceStore } from '$lib/stores/workspace.svelte';
import { describeInputs, findByName, parseInputs, resolvePath, UsageError, type Named } from './inputs';

/** The command this process was started with, or `null` when it is the app. */
export async function takeHeadlessCommand(): Promise<LiatirHeadlessCommand | null> {
  const api = liatir();
  if (!api) return null;
  return await api.invoke('lia_headless_take') as LiatirHeadlessCommand | null;
}

function print(text: string, error = false): Promise<void> {
  return liatir()!.invoke('lia_headless_print', { text: `${text}\n`, error }).then(() => {});
}

/** Runs `command` and exits with its status. Never returns. */
export async function runHeadlessCommand(command: LiatirHeadlessCommand): Promise<void> {
  let status: LiatirHeadlessExitStatus;
  try {
    status = await execute(command);
  } catch (error) {
    await print(`liatir: ${error instanceof Error ? error.message : String(error)}`, true);
    status = error instanceof UsageError ? LIATIR_HEADLESS_EXIT.usage : LIATIR_HEADLESS_EXIT.failed;
  }
  await liatir()!.invoke('lia_headless_exit', { status });
}

async function execute(command: LiatirHeadlessCommand): Promise<LiatirHeadlessExitStatus> {
  switch (command.command) {
    case 'run': return run(command);
    case 'help': return help(command);
    case 'list': return list(command);
    case 'models-install': return installModel(command.name);
    case 'plugins-import': return importPlugin(resolvePath(command.cwd, command.file));
    case 'pipelines-import': return importPipeline(command, resolvePath(command.cwd, command.file));
  }
}

/** Opens the workspace a command names, creating it, or else the one opened last. */
async function openWorkspace(name: string | undefined): Promise<void> {
  await workspaceStore.init();
  let target = name === undefined
    ? workspaceStore.active
    : workspaceStore.workspaces.find((w) => w.name.toLowerCase() === name.trim().toLowerCase()) ?? null;
  if (!target && name !== undefined) {
    target = await workspaceStore.create(name);
    await print(`Created the workspace "${target.name}".`);
  }
  if (!target) {
    throw new UsageError('No workspace has been opened in Liatir yet. Choose one with --workspace <name>.');
  }
  if (target.id !== workspaceStore.activeId && !(await workspaceStore.switchTo(target.id))) {
    throw new Error(`Could not open the workspace "${target.name}".`);
  }
  // As at the app's startup: a run an earlier process left unsettled, such as a command stopped with
  // Ctrl+C, is settled before new work starts.
  await executionRuns.init();
  await reconcileExecutionResults();
  await Promise.all([
    pipelineStore.init(),
    dataFiles.init(),
    aiModelsStore.init(),
    liaPluginsStore.init(),
    pythonScripts.init(),
    externalWorkflowsStore.init(),
  ]);
}

type Runnable =
  | { kind: 'step'; definition: LiatirStepDefinition; group: string }
  | { kind: 'pipeline'; id: string; name: string };

function stepGroup(definition: LiatirStepDefinition): string {
  if (definition.id.startsWith(LIA_PLUGIN_STEP_PREFIX)) return 'Plugins';
  if (definition.id.startsWith(LIATIR_SCRIPT_STEP_PREFIX)) return 'Scripts';
  if (definition.id.startsWith(LIATIR_EXTERNAL_WORKFLOW_STEP_PREFIX)) return 'External Workflows';
  if (definition.type === 'ai-tool') return 'AI Tools';
  return 'Tools';
}

/** Built-in tools are named by their id, such as `fastqc`; what a user made, by its own name. */
function commandName(definition: LiatirStepDefinition, group: string): string {
  return group === 'Tools' || group === 'AI Tools' ? definition.id : definition.label;
}

function runnables(): Named<Runnable>[] {
  const steps = allStepDefinitions().map((definition): Named<Runnable> => {
    const group = stepGroup(definition);
    const bareId = definition.id.slice(definition.id.indexOf(':') + 1);
    return {
      names: [definition.id, bareId, definition.label],
      description: `${group.replace(/s$/, '').toLowerCase()} ${definition.label}`,
      value: { kind: 'step', definition, group },
    };
  });
  const pipelines = pipelineStore.savedPipelines.map((saved): Named<Runnable> => ({
    names: [saved.name],
    description: `pipeline ${saved.name}`,
    value: { kind: 'pipeline', id: saved.id, name: saved.name },
  }));
  return [...steps, ...pipelines];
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
    start: (runId, _supplied, resolved) => pipelineStore.run([node], [], {
      pipelineId: null,
      pipelineName: definition.label,
      runId,
      initiator: { kind: 'cli' },
      mcpInputs: resolved,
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
    start: (runId, supplied) =>
      pipelineStore.runSavedPipeline(saved.id, String(saved.updatedAt), runId, { kind: 'cli' }, schema, supplied),
  };
}

function plan(target: Runnable): RunPlan {
  return target.kind === 'step' ? stepPlan(target.definition) : pipelinePlan(target.id);
}

async function run(command: Extract<LiatirHeadlessCommand, { command: 'run' }>): Promise<LiatirHeadlessExitStatus> {
  await openWorkspace(command.workspace);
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

  await print(`Running ${target.label} in the workspace "${workspaceStore.active?.name}".`);
  const runId = crypto.randomUUID();
  const progress = watchProgress(runId);
  let execution: LiatirExecutionRecord | null;
  try {
    execution = await target.start(runId, supplied, resolved);
  } finally {
    await progress.stop();
  }
  if (!execution) throw new Error(`${target.label} could not start.`);
  return report(execution);
}

const TERMINAL = new Set(['done', 'error', 'cancelled', 'interrupted']);

/**
 * Prints each step as it starts and as it ends. The engine records every step as a child run, so
 * reading those records shows progress without the engine knowing it is watched.
 */
function watchProgress(rootRunId: string) {
  const printed = new Map<string, string>();
  let printing = Promise.resolve();
  const descendants = (runId: string): LiatirExecutionRecord[] =>
    executionRuns.childrenOf(runId).flatMap((child) => [child, ...descendants(child.identity.runId)]);
  const check = () => {
    for (const record of descendants(rootRunId)) {
      const key = record.identity.runId;
      if (record.status !== 'running' && !TERMINAL.has(record.status)) continue;
      if (printed.get(key) === record.status) continue;
      printed.set(key, record.status);
      const line = record.status === 'running'
        ? `  ${record.label}: started`
        : `  ${record.label}: ${record.status}`
          + (record.endedAt ? ` after ${seconds(record.endedAt - record.startedAt)}` : '')
          + (record.error ? `: ${record.error}` : '');
      printing = printing.then(() => print(line));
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

async function report(execution: LiatirExecutionRecord): Promise<LiatirHeadlessExitStatus> {
  const runId = execution.identity.runId;
  await analysisRuns.init();
  const result = analysisRuns.runs.find((candidate) => candidate.id === runId);
  for (const file of result?.outputFiles ?? []) await print(`  ${file.label}: ${file.path}`);
  if (execution.status === 'done') {
    await print(`Done. The Result is in Liatir's Results, run ${runId}.`);
    return LIATIR_HEADLESS_EXIT.success;
  }
  await print(`liatir: the run ended ${execution.status}${execution.error ? `: ${execution.error}` : '.'}`, true);
  return LIATIR_HEADLESS_EXIT.failed;
}

async function help(command: Extract<LiatirHeadlessCommand, { command: 'help' }>): Promise<LiatirHeadlessExitStatus> {
  await openWorkspace(command.workspace);
  const target = findByName(runnables(), command.name, 'liatir list');
  const { label, schema } = plan(target);
  const kind = target.kind === 'step' ? target.group.replace(/s$/, '') : 'Pipeline';
  const name = target.kind === 'step' ? commandName(target.definition, target.group) : target.name;
  const description = target.kind === 'step' ? target.definition.description : '';
  await print([
    `${label} (${kind})`,
    ...(description ? [description] : []),
    '',
    'Inputs:',
    ...describeInputs(schema),
    '',
    `Run it with: liatir run ${quote(name)}${schema.length > 0 ? ' --input <name>=<value>' : ''}`,
  ].join('\n'));
  return LIATIR_HEADLESS_EXIT.success;
}

function quote(name: string): string {
  return /^[\w.:-]+$/.test(name) ? name : `"${name.replaceAll('"', '\\"')}"`;
}

async function list(command: Extract<LiatirHeadlessCommand, { command: 'list' }>): Promise<LiatirHeadlessExitStatus> {
  await openWorkspace(command.workspace);
  const groups = new Map<string, string[][]>();
  for (const { value } of runnables()) {
    const group = value.kind === 'pipeline' ? 'Pipelines' : value.group;
    const row = value.kind === 'pipeline'
      ? [quote(value.name), '']
      : [quote(commandName(value.definition, value.group)), value.definition.label];
    groups.set(group, [...(groups.get(group) ?? []), row]);
  }
  groups.set('AI Models', aiModelsStore.models.map((model) => [
    quote(model.id),
    `${model.name}${model.status === 'installed' ? ' (installed)' : ''}`,
  ]));
  const lines = [`Workspace: ${workspaceStore.active?.name}`];
  for (const group of ['Tools', 'AI Tools', 'Plugins', 'Scripts', 'External Workflows', 'Pipelines', 'AI Models']) {
    const rows = groups.get(group) ?? [];
    if (rows.length === 0) continue;
    const width = Math.max(...rows.map(([name]) => name.length));
    lines.push('', `${group}:`, ...rows.map(([name, about]) => `  ${name.padEnd(width)}  ${about}`.trimEnd()));
  }
  await print(lines.join('\n'));
  return LIATIR_HEADLESS_EXIT.success;
}

async function installModel(name: string): Promise<LiatirHeadlessExitStatus> {
  await aiModelsStore.init();
  const model = findByName(aiModelsStore.models.map((candidate) => ({
    names: [candidate.id, candidate.name],
    description: `AI Model ${candidate.name}`,
    value: candidate,
  })), name, 'liatir list');
  if (model.status === 'installed') {
    await print(`${model.name} is already installed.`);
    return LIATIR_HEADLESS_EXIT.success;
  }
  await print(`Installing ${model.name}.`);
  let lastTenth = -1;
  await aiModelsStore.installRuntimeBoxModel(model.id, (progress) => {
    if (!progress.bytesTotal) return;
    const tenth = Math.floor((10 * progress.bytesDownloaded) / progress.bytesTotal);
    if (tenth === lastTenth) return;
    lastTenth = tenth;
    void print(`  ${tenth * 10}% of ${(progress.bytesTotal / 1e9).toFixed(1)} GB`);
  });
  await print(`Installed ${model.name}.`);
  return LIATIR_HEADLESS_EXIT.success;
}

/** A path given on the command line that is not a file is a usage error, found before anything starts. */
async function requireFile(path: string): Promise<void> {
  try {
    await liatir()!.invoke('lia_file_size', { path });
  } catch {
    throw new UsageError(`File not found: ${path}`);
  }
}

async function importPlugin(path: string): Promise<LiatirHeadlessExitStatus> {
  await requireFile(path);
  await liaPluginsStore.init();
  const plugin = await liaPluginsStore.importFromPath(path);
  await print(`Imported the Plugin ${plugin.name}.`);
  return LIATIR_HEADLESS_EXIT.success;
}

async function importPipeline(
  command: Extract<LiatirHeadlessCommand, { command: 'pipelines-import' }>,
  path: string,
): Promise<LiatirHeadlessExitStatus> {
  await requireFile(path);
  await openWorkspace(command.workspace);
  const json = await liatir()!.invoke('lia_read_file_text', { path }) as string;
  const pipeline = pipelineStore.importFromJson(json);
  if (!pipeline) throw new UsageError(`${path} is not a pipeline exported from Liatir.`);
  await pipelineStore.addImported(pipeline);
  await print(`Imported the pipeline "${pipeline.name}" into the workspace "${workspaceStore.active?.name}".`);
  return LIATIR_HEADLESS_EXIT.success;
}
