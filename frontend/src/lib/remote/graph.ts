/**
 * A pipeline on its way to a server: what it takes along, what keeps it on this computer, and how
 * the server makes it its own again. Pure, so that it can be tested without either.
 */
import type { Edge, Node } from '@xyflow/svelte';
import {
  LIATIR_EXTERNAL_WORKFLOW_STEP_PREFIX,
  LIATIR_REMOTE_FILE_PREFIX,
  LIATIR_SCRIPT_STEP_PREFIX,
  type LiatirAIModelRecord,
  type LiatirRemoteJob,
  type LiatirRemotePipeline,
  type LiatirRemotePlugin,
  type LiatirStepDefinition,
} from '@liatir/core';
import { compatibleRunnableAIModels } from '$lib/ai/tool-models';
import { isExecutablePipelineNode } from '$lib/types/pipeline';

export interface PipelineGraph {
  id: string | null;
  name: string;
  nodes: Node[];
  edges: Edge[];
}

/** A pipeline ready to be sent: `paths` are the files of this computer it needs. */
export type OutgoingPipeline = Pick<LiatirRemoteJob, 'pipeline' | 'pipelines' | 'plugins'> & { paths: string[] };

/** What this computer knows about the steps of pipelines. */
export interface OutgoingSteps {
  definition(stepId: string): LiatirStepDefinition | undefined;
  /** The Plugin behind a step, when it is one. */
  plugin(stepId: string): Omit<LiatirRemotePlugin, 'stepId'> | null;
}

/** What the server knows about them. */
export interface ServerSteps {
  definition(stepId: string): LiatirStepDefinition | undefined;
  /** The step of the server's own copy of a Plugin. */
  pluginStep(plugin: LiatirRemotePlugin): string | undefined;
  models: LiatirAIModelRecord[];
}

const PIPE = '@pipe:';

/** `value` with every text in it, however deep, changed by `change`. */
export function mapStrings<T>(value: T, change: (text: string) => string): T {
  if (typeof value === 'string') return change(value) as T;
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, change)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, change)])) as T;
  }
  return value;
}

function labelOf(node: Node, fallback: string): string {
  return String(node.data?.label ?? '').trim() || fallback;
}

/**
 * The pipeline `root` as it is sent, with the saved pipelines its sub-pipeline steps run. Throws,
 * naming the step, when one can only run on this computer.
 */
export function outgoingPipeline(root: PipelineGraph, saved: PipelineGraph[], steps: OutgoingSteps): OutgoingPipeline {
  const paths: string[] = [];
  const plugins = new Map<string, LiatirRemotePlugin>();
  const pipelines = new Map<string, LiatirRemotePipeline | null>();

  const file = (path: string): string => {
    const known = paths.indexOf(path);
    return `${LIATIR_REMOTE_FILE_PREFIX}${known >= 0 ? known : paths.push(path) - 1}`;
  };

  const stays = (what: string): never => {
    throw new Error(`${what}, which can only run on this computer.`);
  };

  function outgoing(graph: PipelineGraph): LiatirRemotePipeline {
    const nodes = JSON.parse(JSON.stringify(graph.nodes.filter(isExecutablePipelineNode))) as Node[];
    const filesFrom = new Set<string>();
    for (const node of nodes) {
      if (node.type === 'api-request') stays(`"${labelOf(node, 'API request')}" is an API Connector request`);
      if (node.type === 'sub-pipeline') {
        const id = String(node.data.pipelineId ?? '');
        const sub = saved.find((candidate) => candidate.id === id);
        if (sub && !pipelines.has(id)) {
          pipelines.set(id, null);
          pipelines.set(id, outgoing(sub));
        }
      }
      if (node.type !== 'tool') continue;

      const stepId = String(node.data.stepId ?? '');
      const definition = steps.definition(stepId);
      const label = labelOf(node, definition?.label ?? stepId);
      if (stepId.startsWith(LIATIR_SCRIPT_STEP_PREFIX)) stays(`"${label}" is a Script`);
      if (stepId.startsWith(LIATIR_EXTERNAL_WORKFLOW_STEP_PREFIX)) stays(`"${label}" is an External Workflow`);
      if (!definition) throw new Error(`"${label}" is not in this Liatir.`);
      const plugin = steps.plugin(stepId);
      if (plugin) plugins.set(stepId, { stepId, ...plugin });

      const inputs = { ...(node.data.inputs as Record<string, unknown> | undefined) };
      for (const [key, field] of Object.entries(definition.inputSchema)) {
        const value = inputs[key];
        if (field.type !== 'file' || typeof value !== 'string' || value === '') continue;
        if (value.startsWith(PIPE)) filesFrom.add(value.split(':')[1]);
        else inputs[key] = file(value);
      }
      node.data = { ...node.data, inputs };
    }
    // A Variable step that gives a file to another holds its path.
    for (const node of nodes) {
      if (node.type === 'variable' && filesFrom.has(node.id) && node.data.value) {
        node.data = { ...node.data, value: file(String(node.data.value)) };
      }
    }
    return {
      id: graph.id,
      name: graph.name,
      nodes: nodes as unknown as LiatirRemotePipeline['nodes'],
      edges: JSON.parse(JSON.stringify(graph.edges)) as LiatirRemotePipeline['edges'],
    };
  }

  const pipeline = outgoing(root);
  return {
    pipeline,
    pipelines: [...pipelines.values()].filter((sub): sub is LiatirRemotePipeline => sub !== null),
    plugins: [...plugins.values()],
    paths,
  };
}

function pipelinesOf(job: Pick<LiatirRemoteJob, 'pipeline' | 'pipelines'>): LiatirRemotePipeline[] {
  return [job.pipeline, ...job.pipelines];
}

/** What the server lacks to run the job, in words; empty when it has everything. */
export function missingOnServer(job: LiatirRemoteJob, steps: ServerSteps): string[] {
  const missing = new Set<string>();
  for (const node of pipelinesOf(job).flatMap((pipeline) => pipeline.nodes as unknown as Node[])) {
    if (node.type !== 'tool') continue;
    const stepId = String(node.data.stepId ?? '');
    const plugin = job.plugins.find((candidate) => candidate.stepId === stepId);
    if (plugin) {
      if (!steps.pluginStep(plugin)) missing.add(`the Plugin "${plugin.name}", version ${plugin.version}`);
      continue;
    }
    const definition = steps.definition(stepId);
    if (!definition) {
      missing.add(`"${labelOf(node, stepId)}"`);
      continue;
    }
    const modelKey = 'modelInputKey' in definition ? definition.modelInputKey as string | undefined : undefined;
    if (!modelKey) continue;
    const model = (node.data.inputs as Record<string, unknown> | undefined)?.[modelKey]
      ?? definition.inputSchema[modelKey]?.default;
    if (typeof model !== 'string' || model === '' || model.startsWith(PIPE)) continue;
    if (!compatibleRunnableAIModels(definition, steps.models).some((candidate) => candidate.id === model)) {
      missing.add(`the AI Model "${model}"`);
    }
  }
  return [...missing];
}

/** The job's pipelines with the server's own files and Plugins; `files` are where it keeps the job's. */
export function incomingPipelines(
  job: LiatirRemoteJob,
  files: string[],
  pluginStep: ServerSteps['pluginStep'],
): { pipeline: PipelineGraph; pipelines: (PipelineGraph & { id: string })[] } {
  const steps = new Map(job.plugins.map((plugin) => [plugin.stepId, pluginStep(plugin) ?? plugin.stepId]));
  const incoming = (pipeline: LiatirRemotePipeline) => ({
    id: pipeline.id,
    name: pipeline.name,
    nodes: (pipeline.nodes as unknown as Node[]).map((node) => {
      const data = mapStrings(node.data, (text) => {
        const index = text.startsWith(LIATIR_REMOTE_FILE_PREFIX)
          ? Number(text.slice(LIATIR_REMOTE_FILE_PREFIX.length))
          : NaN;
        return files[index] ?? text;
      });
      const stepId = steps.get(String(data.stepId ?? ''));
      return { ...node, data: stepId ? { ...data, stepId } : data };
    }),
    edges: pipeline.edges as unknown as Edge[],
  });
  return {
    pipeline: incoming(job.pipeline),
    pipelines: job.pipelines.map((pipeline) => ({ ...incoming(pipeline), id: pipeline.id ?? '' })),
  };
}
