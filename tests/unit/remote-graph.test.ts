import { describe, expect, it } from 'vitest';
import type { Node } from '@xyflow/svelte';
import type { LiatirAIModelRecord, LiatirRemoteJob, LiatirStepDefinition } from '@liatir/core';
import {
  incomingPipelines,
  mapStrings,
  missingOnServer,
  outgoingPipeline,
  type OutgoingSteps,
  type PipelineGraph,
} from '../../frontend/src/lib/remote/graph';

const definitions: Record<string, unknown> = {
  fastp: { type: 'native-tool', label: 'fastp', inputSchema: { r1: { type: 'file' }, r2: { type: 'file' }, threads: { type: 'string' } } },
  predict: { type: 'ai-tool', label: 'Predict', modelInputKey: 'model', inputSchema: { model: { type: 'string', default: 'small' } } },
  'plugin:here': { type: 'lia-plugin', label: 'Counter', inputSchema: {} },
};

const here: OutgoingSteps = {
  definition: (stepId) => definitions[stepId] as LiatirStepDefinition | undefined,
  plugin: (stepId) => stepId === 'plugin:here' ? { name: 'Counter', version: '1.2.0' } : null,
};

function node(id: string, type: string, data: Record<string, unknown>): Node {
  return { id, type, position: { x: 0, y: 0 }, data };
}

const tool = (id: string, stepId: string, inputs: Record<string, unknown> = {}) => node(id, 'tool', { stepId, inputs });

function graph(nodes: Node[], id: string | null = 'root'): PipelineGraph {
  return { id, name: id ?? 'Untitled', nodes, edges: [] };
}

function sent(nodes: Node[], saved: PipelineGraph[] = []) {
  return outgoingPipeline(graph(nodes), saved, here);
}

/** What the server receives, as it reads it. */
function job(nodes: Node[], saved: PipelineGraph[] = []): LiatirRemoteJob {
  const { paths, ...outgoing } = sent(nodes, saved);
  return JSON.parse(JSON.stringify({
    protocol: 1,
    runId: 'run',
    ...outgoing,
    files: paths.map((path) => ({ name: path, size: 1, sha256: '0' })),
  })) as LiatirRemoteJob;
}

const inputs = (pipeline: { nodes: unknown[] }, index = 0) => (pipeline.nodes as Node[])[index].data.inputs;

describe('a pipeline on its way to a server', () => {
  it('takes each file along once, and leaves what comes from another step', () => {
    const { pipeline, paths } = sent([
      tool('a', 'fastp', { r1: '/data/x.fq', r2: '/data/y.fq', threads: '/data/x.fq' }),
      tool('b', 'fastp', { r1: '/data/x.fq', r2: '@pipe:a:out', threads: '' }),
    ]);
    expect(paths).toEqual(['/data/x.fq', '/data/y.fq']);
    expect(inputs(pipeline)).toEqual({ r1: 'liatir-file:0', r2: 'liatir-file:1', threads: '/data/x.fq' });
    expect(inputs(pipeline, 1)).toEqual({ r1: 'liatir-file:0', r2: '@pipe:a:out', threads: '' });
  });

  it('takes the file a Variable step gives to another, and no other Variable', () => {
    const { pipeline, paths } = sent([
      node('path', 'variable', { value: '/data/x.fq' }),
      node('text', 'variable', { value: '/data/not-a-file' }),
      tool('a', 'fastp', { r1: '@pipe:path:value', threads: '@pipe:text:value' }),
    ]);
    expect(paths).toEqual(['/data/x.fq']);
    expect((pipeline.nodes as unknown as Node[]).map((sentNode) => sentNode.data.value)).toEqual(['liatir-file:0', '/data/not-a-file', undefined]);
  });

  it('takes its sub-pipelines along, with their files, even in a circle', () => {
    const sub = graph([
      tool('c', 'fastp', { r1: '/data/z.fq' }),
      node('again', 'sub-pipeline', { pipelineId: 'sub' }),
    ], 'sub');
    const { pipelines, paths } = sent([node('s', 'sub-pipeline', { pipelineId: 'sub' })], [sub, graph([], 'unused')]);
    expect(pipelines.map(({ id }) => id)).toEqual(['sub']);
    expect(inputs(pipelines[0])).toEqual({ r1: 'liatir-file:0' });
    expect(paths).toEqual(['/data/z.fq']);
  });

  it('changes nothing in the pipeline on this computer', () => {
    const nodes = [tool('a', 'fastp', { r1: '/data/x.fq' })];
    sent(nodes);
    expect(inputs({ nodes })).toEqual({ r1: '/data/x.fq' });
  });

  it('leaves notes and the start behind', () => {
    const { pipeline } = sent([node('start', 'start', {}), node('note', 'note', { text: 'hi' }), tool('a', 'fastp')]);
    expect((pipeline.nodes as unknown as Node[]).map(({ id }) => id)).toEqual(['a']);
  });

  it.each([
    ['an API Connector request', node('x', 'api-request', { label: 'Fetch' }), /"Fetch" is an API Connector request/],
    ['a Script', tool('x', 'script:1'), /is a Script/],
    ['an External Workflow', tool('x', 'external-workflow:1'), /is an External Workflow/],
    ['an unknown step', tool('x', 'gone'), /"gone" is not in this Liatir/],
  ])('refuses %s', (_, step, message) => {
    expect(() => sent([step])).toThrow(message);
  });
});

describe('a pipeline that reached a server', () => {
  const small = { id: 'small', capabilities: [] } as unknown as LiatirAIModelRecord;

  function missing(remote: LiatirRemoteJob, models: LiatirAIModelRecord[] = []) {
    return missingOnServer(remote, {
      definition: here.definition,
      pluginStep: ({ version }) => version === '1.2.0' ? 'plugin:there' : undefined,
      models,
    });
  }

  it('finds its files and the server\'s own copy of its Plugins', () => {
    const remote = job([tool('a', 'fastp', { r1: '/data/x.fq', r2: '/data/y.fq' }), tool('b', 'plugin:here')]);
    const { pipeline } = incomingPipelines(remote, ['/srv/x.fq', '/srv/y.fq'], () => 'plugin:there');
    expect(inputs(pipeline)).toEqual({ r1: '/srv/x.fq', r2: '/srv/y.fq' });
    expect(pipeline.nodes[1].data.stepId).toBe('plugin:there');
  });

  it('lacks nothing when the server has it all', () => {
    expect(missing(job([tool('a', 'fastp'), tool('b', 'plugin:here'), tool('c', 'predict')]), [small])).toEqual([]);
  });

  it('names what the server lacks, once, sub-pipelines included', () => {
    const sub = graph([tool('d', 'predict', { model: 'large' })], 'sub');
    const remote = job([tool('b', 'plugin:here'), tool('b2', 'plugin:here'), tool('c', 'predict'), node('s', 'sub-pipeline', { pipelineId: 'sub' })], [sub]);
    remote.plugins[0].version = '2.0.0';
    expect(missing(remote, [])).toEqual(['the Plugin "Counter", version 2.0.0', 'the AI Model "small"', 'the AI Model "large"']);
  });
});

it('changes every text, however deep', () => {
  expect(mapStrings({ a: 'x', b: ['x', 1, null, { c: 'x' }] }, (text) => `${text}!`)).toEqual({ a: 'x!', b: ['x!', 1, null, { c: 'x!' }] });
});
