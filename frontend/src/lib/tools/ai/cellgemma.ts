import {
  CELLGEMMA_MODEL_ID, CELLGEMMA_REVISION, CELLGEMMA_TABLES, cellGemmaDefinition,
  cellGemmaInputs, validatedCellGemmaTable,
  type CellGemmaResultManifest, type JsonValue, type LiatirAIModelRecord, type LiatirArtifactLineageSource,
} from '@liatir/core';
import { liatir } from '$lib/api';
import { aiRunMetadata, type AIRunContext } from '$lib/ai/direct-run-context';
import { cachePathForModel, getAIHardwareInfo, runAIPython, type AIPythonRunResult } from '$lib/ai/runtime';
import { inspectAnnDataArtifact } from '$lib/scientific-artifacts';
import { aiModelsStore } from '$lib/stores/aiModels.svelte';
import type { RunOutputFile } from '$lib/types/pipeline';
import type { ToolOutput } from '$lib/types/tool-output';

const LAUNCH_RUNNER = `
import io
import json
from pathlib import Path
import runpy
import sys
payload = json.load(sys.stdin)
sys.stdin = io.StringIO(json.dumps(payload))
runpy.run_path(str(Path(payload["runtimePath"]) / "runners/cellgemma/runner.py"), run_name="__main__")
`;

async function fileIdentity(path: string) {
  const api = liatir();
  if (!api) throw new Error('Liatir API not available');
  return api.invoke('lia_file_identity', { path }) as Promise<{ sha256: string; sizeBytes: number }>;
}

function source(sha256: string, fieldKey: string): LiatirArtifactLineageSource {
  return { artifactId: `sha256:${sha256}`, digest: { algorithm: 'sha256', value: sha256 }, role: 'input', fieldKey };
}

export async function finalizeCellGemmaResult(
  model: LiatirAIModelRecord,
  inputs: Record<string, string>,
  result: AIPythonRunResult,
  outputDir: string,
) {
  if (!result.ok) throw new Error(result.stderr || `CellGemma exited with code ${result.exitCode}.`);
  if (!result.runtimeBoxActivation) throw new Error('CellGemma result is missing signed Runtime Box provenance.');
  const lastLine = result.stdout.trim().split(/\r?\n/u).at(-1) ?? '';
  const manifest = JSON.parse(lastLine) as CellGemmaResultManifest;
  const { summary, sha256, preview, comparison } = manifest;
  const request = cellGemmaInputs(inputs);
  if (summary.schemaVersion !== 1 || summary.modelRevision !== CELLGEMMA_REVISION
      || summary.profile !== request.referenceProfileId || summary.mode !== request.mode
      || summary.seed !== request.seed || summary.modelPrecision !== 'bfloat16'
      || (request.mode === 'expression' && summary.decoderPrecision !== 'float32')
      || !Number.isSafeInteger(summary.controlsAtTokenLimit)) {
    throw new Error('CellGemma result does not match the requested model, precision and reference.');
  }
  const sources = [source(summary.studySha256, 'studyFile')];
  if (typeof summary.controlSha256 !== 'string') throw new Error('CellGemma result is missing its control file identity.');
  sources.push(source(summary.controlSha256, request.inputFile ? 'inputFile' : 'officialControl'));
  const lineage = {
    sources,
    transformation: {
      id: cellGemmaDefinition.id, label: cellGemmaDefinition.label, version: '1',
      sourceRevision: CELLGEMMA_REVISION,
      parameters: { modelId: model.id, profile: summary.profile, mode: summary.mode, seed: request.seed },
    },
  };
  const outputFiles: RunOutputFile[] = [];
  const sideEffects: RunOutputFile[] = [];
  const required = ['ranked-genes.tsv', 'summary.json', 'generation.jsonl'];
  if (request.mode === 'expression') required.push('predicted-expression.tsv');
  if (Object.keys(sha256).length !== required.length) throw new Error('Unexpected CellGemma output manifest.');
  for (const name of required) {
    const path = `${outputDir}/${name}`;
    const identity = await fileIdentity(path);
    if (identity.sha256 !== sha256[name] || identity.sizeBytes === 0) {
      throw new Error(`The CellGemma result file failed its integrity check: ${name}.`);
    }
    if (name === 'generation.jsonl') {
      sideEffects.push({ path, label: 'Generation trace', ext: 'jsonl', size: identity.sizeBytes, role: 'intermediate' });
      continue;
    }
    const key = name === CELLGEMMA_TABLES.rankedGenes.name ? 'rankedGenes'
      : name === CELLGEMMA_TABLES.predictedExpression.name ? 'predictedExpression' : 'summaryJson';
    const field = cellGemmaDefinition.outputSchema[key];
    outputFiles.push({
      path, fieldKey: key, label: field.label!, ext: field.ext![0], size: identity.sizeBytes,
      ...(key === 'summaryJson' ? {} : {
        scientific: validatedCellGemmaTable(key, identity,
          key === 'rankedGenes' ? summary.rankCount : summary.controlCount * summary.geneCount,
          lineage, new Date().toISOString()),
      }),
    });
  }
  const provenance = {
    ...summary, runtimeBoxActivation: result.runtimeBoxActivation as unknown as JsonValue, outputSha256: sha256,
  };
  const output: ToolOutput = { sections: [{
    type: 'text', label: 'Research prediction',
    content: 'Ranks describe deviations from the dataset’s expected response. Predicted expression uses the reference’s log1p scale. These tables contain model estimates.',
  }] };
  for (const sign of ['+', '-']) {
    const rows = preview.filter((row) => row[2] === sign).map(([id, , , rank, gene]) => [id, rank, gene]);
    if (rows.length) output.sections.push({
      type: 'table', label: sign === '+' ? 'Higher than expected (preview)' : 'Lower than expected (preview)',
      headers: ['Control', 'Rank', 'Gene'], rows,
    });
  }
  if (comparison.length) {
    output.sections.push({
      type: 'plotly', plotlyType: 'bar', title: 'Expression comparison for the first control',
      data: ['Control', 'Expected response', 'Predicted expression'].map((name, i) => ({
        type: 'bar', name, x: comparison.map(row => row[0]), y: comparison.map(row => row[i + 1]),
      })),
      layout: { barmode: 'group', yaxis: { title: { text: 'Expression (log1p scale)' } } },
    });
  }
  const notes: string[] = [];
  if (summary.controlsAtTokenLimit) {
    notes.push(`For ${summary.controlsAtTokenLimit} of ${summary.controlCount} controls, CellGemma reached its 8,192-token limit before finishing its list. As in Google's reference code, the genes it listed are used. Genes it did not reach keep the expected response.`);
  }
  if (summary.discarded || summary.duplicates) {
    notes.push(`Discarded tokens: ${summary.discarded}. Repeated genes: ${summary.duplicates}.`);
  }
  if (notes.length) output.sections.push({
    type: 'text', label: 'Generation notes', content: `${notes.join(' ')} The full generation trace is saved with the run.`,
  });
  return {
    output, outputFiles, sideEffects, metrics: {},
    values: { provenance }, executionEvidence: { provenance },
  };
}

export async function runCellGemmaStep(
  inputs: Record<string, string>,
  outputDir: string,
  onLog: (message: string) => void,
  context?: AIRunContext,
) {
  const request = cellGemmaInputs(inputs);
  await aiModelsStore.init();
  const model = aiModelsStore.byId(inputs.modelId);
  if (model?.id !== CELLGEMMA_MODEL_ID || model.status !== 'installed' || model.enabled === false || !model.runtimePath) {
    throw new Error('Install the CellGemma E4B AI Model to run this prediction.');
  }
  if (!model.runtimeBoxActivation) throw new Error('Activate a signed CellGemma Runtime Box first.');
  if (request.inputFile) {
    const inspected = await inspectAnnDataArtifact(request.inputFile);
    if (inspected.validation.status === 'invalid') throw new Error('The control file is not a readable AnnData container.');
  }
  const hardware = await getAIHardwareInfo();
  onLog(`Preparing CellGemma reference ${request.referenceProfileId}.`);
  const result = await runAIPython(model, LAUNCH_RUNNER, {
    ...request, outputDir, runtimePath: model.runtimePath, modelCacheDir: cachePathForModel(model),
    hostDriver: hardware.wslNvidiaDriverVersion ?? hardware.nvidiaDriverVersion ?? null,
  }, {
    jobLabel: context?.runKind === 'pipeline-step'
      ? `${context.pipelineName}: ${cellGemmaDefinition.label}` : cellGemmaDefinition.label,
    metadata: { toolId: cellGemmaDefinition.id, ...(context ? aiRunMetadata(context) : {}) },
    signal: context?.signal, onJobId: context?.onJobId, workspaceId: context?.execution.workspaceId,
    runId: context?.execution.runId, onLog,
  });
  if (result.stderr.trim()) onLog(result.stderr.trim());
  return finalizeCellGemmaResult(model, inputs, result, outputDir);
}
