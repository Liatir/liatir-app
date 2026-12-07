/**
 * Runs the command a headless Liatir was started with (`liatir run` and the rest), then ends the
 * process with its exit status.
 *
 * Every command goes through what the app already does: a run is handed to the pipeline engine as
 * Local MCP hands it a saved pipeline, with the same input contract and validation, so the command
 * line and the app cannot produce different results. A single tool becomes a one-step graph that
 * nobody saves. Rust parsed the command line and provides the terminal; see
 * `src-tauri/src/bridge/headless.rs`.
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
  type LiatirHeadlessHelpJson,
  type LiatirHeadlessJson,
  type LiatirHeadlessListJson,
  type LiatirHeadlessModelInstallJson,
  type LiatirHeadlessPipelineImportJson,
  type LiatirHeadlessPluginImportJson,
  type LiatirHeadlessRunJson,
  type LiatirHeadlessRunnable,
  type LiatirHeadlessRunnableKind,
  type LiatirHeadlessRunReport,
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
import {
  describeInputs,
  findByName,
  inputReports,
  parseInputs,
  resolvePath,
  UsageError,
  type Named,
} from './inputs';

/** The command this process was started with, or `null` when it is the app. */
export async function takeHeadlessCommand(): Promise<LiatirHeadlessCommand | null> {
  const api = liatir();
  if (!api) return null;
  return await api.invoke('lia_headless_take') as LiatirHeadlessCommand | null;
}

function print(text: string, error = false): Promise<void> {
  return liatir()!.invoke('lia_headless_print', { text: `${text}\n`, error }).then(() => {});
}

/** Whether `--json` asked for the outcome as JSON. One process runs one command, so it is set once. */
let jsonOutput = false;

/**
 * Prints text for the person at the terminal: progress, and the outcome in words. With `--json`,
 * standard output holds the JSON document alone, so this prints nothing. Errors go to standard
 * error with `print` either way.
 */
function say(text: string): Promise<void> {
  return jsonOutput ? Promise.resolve() : print(text);
}

/** Runs `command` and exits with its status. Never returns. */
export async function runHeadlessCommand(command: LiatirHeadlessCommand): Promise<void> {
  jsonOutput = command.json;
  let outcome: LiatirHeadlessJson;
  try {
    outcome = await execute(command);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await print(`liatir: ${message}`, true);
    outcome = {
      status: error instanceof UsageError ? LIATIR_HEADLESS_EXIT.usage : LIATIR_HEADLESS_EXIT.failed,
      error: message,
    };
  }
  if (jsonOutput) await print(JSON.stringify(outcome, null, 2));
  await liatir()!.invoke('lia_headless_exit', { status: outcome.status });
}

async function execute(command: LiatirHeadlessCommand): Promise<LiatirHeadlessJson> {
  switch (command.command) {
    case 'run': return run(command);
    case 'help': return help(command);
    case 'list': return list(command);
    case 'models-install': return installModel(command.name);
    case 'plugins-import': return importPlugin(resolvePath(command.cwd, command.file));
    case 'pipelines-import': return importPipeline(command, resolvePath(command.cwd, command.file));
  }
}

/** Opens the workspace a command names, creating it, or else the one opened last. Returns its name. */
async function openWorkspace(name: string | undefined): Promise<string> {
  await workspaceStore.init();
  let target = name === undefined
    ? workspaceStore.active
    : workspaceStore.workspaces.find((w) => w.name.toLowerCase() === name.trim().toLowerCase()) ?? null;
  if (!target && name !== undefined) {
    target = await workspaceStore.create(name);
    await say(`Created the workspace "${target.name}".`);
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
  return target.name;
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
  return target.kind === 'pipeline' ? pipelinePlan(target.id) : stepPlan(target.definition);
}

async function run(command: Extract<LiatirHeadlessCommand, { command: 'run' }>): Promise<LiatirHeadlessRunJson> {
  const workspace = await openWorkspace(command.workspace);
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

  await say(`Running ${target.label} in the workspace "${workspace}".`);
  const runId = crypto.randomUUID();
  const progress = watchProgress(runId);
  let execution: LiatirExecutionRecord | null;
  try {
    execution = await target.start(runId, supplied, resolved);
  } finally {
    await progress.stop();
  }
  if (!execution) throw new Error(`${target.label} could not start.`);
  return report(execution, workspace);
}

/** Every step of a run, sub-pipeline steps included: the engine records each as a child run. */
function steps(runId: string): LiatirExecutionRecord[] {
  return executionRuns.childrenOf(runId).flatMap((child) => [child, ...steps(child.identity.runId)]);
}

const TERMINAL = new Set(['done', 'error', 'cancelled', 'interrupted']);

/**
 * Prints each step as it starts and as it ends. Reading the engine's records of the steps shows
 * progress without the engine knowing it is watched.
 */
function watchProgress(rootRunId: string) {
  const printed = new Map<string, string>();
  let printing = Promise.resolve();
  const check = () => {
    for (const record of steps(rootRunId)) {
      const key = record.identity.runId;
      if (record.status !== 'running' && !TERMINAL.has(record.status)) continue;
      if (printed.get(key) === record.status) continue;
      printed.set(key, record.status);
      const line = record.status === 'running'
        ? `  ${record.label}: started`
        : `  ${record.label}: ${record.status}`
          + (record.endedAt ? ` after ${seconds(record.endedAt - record.startedAt)}` : '')
          + (record.error ? `: ${record.error}` : '');
      printing = printing.then(() => say(line));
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

async function report(execution: LiatirExecutionRecord, workspace: string): Promise<LiatirHeadlessRunJson> {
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
  for (const file of run.outputs) await say(`  ${file.label}: ${file.path}`);
  if (execution.status === 'done') {
    await say(`Done. The Result is in Liatir's Results, run ${runId}.`);
    return { status: LIATIR_HEADLESS_EXIT.success, workspace, run };
  }
  const error = `the run ended ${execution.status}${execution.error ? `: ${execution.error}` : '.'}`;
  await print(`liatir: ${error}`, true);
  return { status: LIATIR_HEADLESS_EXIT.failed, error, workspace, run };
}

async function help(command: Extract<LiatirHeadlessCommand, { command: 'help' }>): Promise<LiatirHeadlessHelpJson> {
  const workspace = await openWorkspace(command.workspace);
  const target = findByName(runnables(), command.name, 'liatir list');
  const { label, schema } = plan(target);
  const name = runnableName(target);
  const description = target.kind === 'pipeline' ? undefined : target.definition.description;
  const inputs = inputReports(schema);
  await say([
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

function quote(name: string): string {
  return /^[\w.:-]+$/.test(name) ? name : `"${name.replaceAll('"', '\\"')}"`;
}

async function list(command: Extract<LiatirHeadlessCommand, { command: 'list' }>): Promise<LiatirHeadlessListJson> {
  const workspace = await openWorkspace(command.workspace);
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
  await say(lines.join('\n'));
  return { status: LIATIR_HEADLESS_EXIT.success, workspace, runnables: items, models };
}

async function installModel(name: string): Promise<LiatirHeadlessModelInstallJson> {
  await aiModelsStore.init();
  const model = findByName(aiModelsStore.models.map((candidate) => ({
    names: [candidate.id, candidate.name],
    description: `AI Model ${candidate.name}`,
    value: candidate,
  })), name, 'liatir list');
  const installed = { name: model.id, label: model.name, installed: true };
  if (model.status === 'installed') {
    await say(`${model.name} is already installed.`);
    return { status: LIATIR_HEADLESS_EXIT.success, model: installed, alreadyInstalled: true };
  }
  await say(`Installing ${model.name}.`);
  let lastTenth = -1;
  await aiModelsStore.installRuntimeBoxModel(model.id, (progress) => {
    if (!progress.bytesTotal) return;
    const tenth = Math.floor((10 * progress.bytesDownloaded) / progress.bytesTotal);
    if (tenth === lastTenth) return;
    lastTenth = tenth;
    void say(`  ${tenth * 10}% of ${(progress.bytesTotal / 1e9).toFixed(1)} GB`);
  });
  await say(`Installed ${model.name}.`);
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

async function importPlugin(path: string): Promise<LiatirHeadlessPluginImportJson> {
  await requireFile(path);
  await liaPluginsStore.init();
  const plugin = await liaPluginsStore.importFromPath(path);
  await say(`Imported the Plugin ${plugin.name}.`);
  return { status: LIATIR_HEADLESS_EXIT.success, plugin: { name: plugin.name } };
}

async function importPipeline(
  command: Extract<LiatirHeadlessCommand, { command: 'pipelines-import' }>,
  path: string,
): Promise<LiatirHeadlessPipelineImportJson> {
  await requireFile(path);
  const workspace = await openWorkspace(command.workspace);
  const json = await liatir()!.invoke('lia_read_file_text', { path }) as string;
  const pipeline = pipelineStore.importFromJson(json);
  if (!pipeline) throw new UsageError(`${path} is not a pipeline exported from Liatir.`);
  await pipelineStore.addImported(pipeline);
  await say(`Imported the pipeline "${pipeline.name}" into the workspace "${workspace}".`);
  return { status: LIATIR_HEADLESS_EXIT.success, workspace, pipeline: { name: pipeline.name } };
}
