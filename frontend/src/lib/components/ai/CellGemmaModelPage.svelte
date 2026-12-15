<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import {
    CELLGEMMA_MODEL_ID, CELLGEMMA_PROFILES, cellGemmaDefinition, cellGemmaInputs,
    createLiatirRootExecutionIdentity, type CellGemmaProfile,
  } from '@liatir/core';
  import PageHeader from '$lib/components/layout/PageHeader.svelte';
  import PageContent from '$lib/components/layout/PageContent.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import FilePickerPopup from '$lib/components/ui/FilePickerPopup.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ToolResultView from '$lib/components/ui/ToolResultView.svelte';
  import RunRecord from '$lib/components/ui/RunRecord.svelte';
  import { aiModelsStore } from '$lib/stores/aiModels.svelte';
  import { analysisRuns } from '$lib/stores/analysisRuns.svelte';
  import { dataFiles } from '$lib/stores/dataFiles.svelte';
  import { executionRuns } from '$lib/stores/executionRuns.svelte';
  import { jobsStore } from '$lib/stores/jobs.svelte';
  import { workspaceStore } from '$lib/stores/workspace.svelte';
  import { ensureRunOutputDir } from '$lib/execution/run-storage';
  import { finalizeExecutionResult } from '$lib/execution/finalization';
  import { runCellGemmaStep } from '$lib/tools/ai/cellgemma';
  import type { ToolOutput } from '$lib/types/tool-output';

  const { inputSchema } = cellGemmaDefinition;
  const fieldClass = 'w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm';
  let referenceProfileId = $state<CellGemmaProfile>('tahoe-a549@1');
  let controlSource = $state('example');
  let sampleId = $state<string>(CELLGEMMA_PROFILES['tahoe-a549@1'].exampleId);
  let inputFile = $state('');
  let studyFile = $state('');
  let mode = $state('ranked');
  let seed = $state<number | undefined>(42);
  let submitting = $state(false);
  let error = $state('');
  let selectedRunId = $state<string | null>(null);
  let loadedOutput = $state<ToolOutput | null>(null);

  const model = $derived(aiModelsStore.byId(CELLGEMMA_MODEL_ID));
  const runs = $derived(analysisRuns.byTool(cellGemmaDefinition.id));
  const selectedRun = $derived(runs.find(run => run.id === selectedRunId));
  const activeJob = $derived(jobsStore.jobs.find(job =>
    job.status.type === 'running' && job.metadata?.toolId === cellGemmaDefinition.id
    && job.metadata?.runKind === 'ai-model-direct' && job.workspaceId === workspaceStore.activeId));

  onMount(() => {
    void aiModelsStore.init();
    void analysisRuns.init();
    void dataFiles.init();
    void jobsStore.refresh();
  });

  $effect(() => {
    const id = selectedRun?.id;
    loadedOutput = null;
    if (id) void analysisRuns.loadOutput(id).then(output => {
      if (selectedRunId === id) loadedOutput = output;
    }).catch(() => {
      if (selectedRunId === id) error = 'The saved prediction could not be opened.';
    });
  });

  async function run() {
    const workspaceId = workspaceStore.activeId;
    if (!workspaceId || submitting || model?.status !== 'installed') return;
    const runId = crypto.randomUUID();
    const startedAt = Date.now();
    error = '';
    const params = {
      modelId: CELLGEMMA_MODEL_ID, referenceProfileId, mode, controlSource, studyFile,
      inputFile: controlSource === 'anndata' ? inputFile : '',
      sampleId: controlSource === 'example' ? sampleId : '',
      seed: String(seed ?? 42),
    };
    try { cellGemmaInputs(params); }
    catch (failure) { error = String(failure instanceof Error ? failure.message : failure); return; }
    const inputs = [studyFile, params.inputFile].filter(Boolean);
    const label = CELLGEMMA_PROFILES[referenceProfileId].label;
    const identity = createLiatirRootExecutionIdentity({ runId, runKind: 'ai-model', workspaceId, entityId: CELLGEMMA_MODEL_ID });
    const logs: string[] = [];
    submitting = true;
    try {
      await executionRuns.begin({ identity, label, resultPolicy: 'own', resultId: runId, inputs, params });
      const outputDir = await ensureRunOutputDir(runId);
      const result = await runCellGemmaStep(params, outputDir, message => {
        logs.push(message);
        void executionRuns.appendLog(runId, message, { stream: 'system' }).catch(() => {});
      }, {
        runKind: 'ai-model-direct', execution: identity, analysisRunId: runId, outputDir,
        toolId: cellGemmaDefinition.id, mode: 'cellular-perturbation-prediction',
        label, inputPaths: inputs, params, startedAt, signal: executionRuns.signal(runId),
        onJobId: jobId => {
          void executionRuns.attachJob(runId, jobId).catch(() => {});
          void jobsStore.refresh();
        },
      });
      const endedAt = Date.now();
      await finalizeExecutionResult(runId, 'done', {
        id: runId, tool: cellGemmaDefinition.id, label, inputs, params, startedAt, endedAt,
        durationMs: endedAt - startedAt, output: result.output, outputFiles: result.outputFiles,
        sideEffects: result.sideEffects, error: null, log: logs,
      });
    } catch (failure) {
      const endedAt = Date.now();
      const cancelled = executionRuns.signal(runId)?.aborted;
      error = cancelled ? 'CellGemma run cancelled.' : failure instanceof Error ? failure.message : String(failure);
      if (executionRuns.byId(runId)) await finalizeExecutionResult(runId, cancelled ? 'cancelled' : 'error', {
        id: runId, tool: cellGemmaDefinition.id, label, inputs, params, startedAt, endedAt,
        durationMs: endedAt - startedAt, output: null, sideEffects: [], error, log: logs,
      }).catch(() => {});
    } finally {
      submitting = false;
      selectedRunId = runId;
    }
  }
</script>

<PageHeader title="Cellular Perturbation Prediction" />
<PageContent>
  <div class="mx-auto max-w-4xl space-y-4">
    <Button variant="ghost" onclick={() => goto('/ai')}>AI Models</Button>
    <Card>
      <div class="space-y-4 p-4">
        <p class="text-sm text-text-secondary">Predict how genes respond in a published human cell study. The selected dataset supplies the expected response and, for numerical output, its matching decoder.</p>
        {#if model?.status !== 'installed'}
          <div class="space-y-1">
            <p class="text-sm font-medium">Install required</p>
            <p class="text-sm">Install CellGemma E4B from AI Models. It runs locally on a compatible NVIDIA GPU.</p>
          </div>
        {:else}
          <fieldset disabled={submitting || !!activeJob} class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div><label for="cellgemma-reference">Reference dataset</label>
                <Select id="cellgemma-reference" value={referenceProfileId} options={inputSchema.referenceProfileId.options ?? []}
                  onchange={value => {
                    referenceProfileId = value as CellGemmaProfile;
                    sampleId = CELLGEMMA_PROFILES[referenceProfileId].exampleId;
                  }} />
              </div>
              <div><label for="cellgemma-source">Control data</label>
                <Select id="cellgemma-source" value={controlSource} options={inputSchema.controlSource.options ?? []}
                  onchange={value => (controlSource = value)} />
              </div>
              {#if controlSource === 'example'}
                <div><label for="cellgemma-sample">Official control ID</label>
                  <input id="cellgemma-sample" bind:value={sampleId} class={fieldClass} />
                </div>
              {:else}
                <FilePickerPopup label="Prepared AnnData" files={dataFiles.byExt('h5ad')} value={inputFile}
                  onchange={path => (inputFile = path)} emptyText="Add the control file to Data first." />
              {/if}
              <FilePickerPopup label="Published study record" files={dataFiles.byExt('json')} value={studyFile}
                onchange={path => (studyFile = path)} emptyText="Add the study record to Data first." />
              <div><label for="cellgemma-mode">Output</label>
                <Select id="cellgemma-mode" value={mode} options={inputSchema.mode.options ?? []}
                  onchange={value => (mode = value)} />
              </div>
              <div><label for="cellgemma-seed">Random seed</label>
                <input id="cellgemma-seed" type="number" min="0" max="4294967295" step="1" bind:value={seed} class={fieldClass} />
              </div>
            </div>
          </fieldset>
          {#if controlSource === 'example' && !studyFile}
            <p class="text-sm text-text-secondary">The official example supplies the published condition. Add a study record to use another condition.</p>
          {/if}
          <p class="text-sm text-text-secondary">Research prediction. Compare estimates with experimental measurements before drawing conclusions.</p>
          <div class="flex gap-2">
            <Button variant="primary" testId="cellgemma-run" disabled={submitting || !!activeJob || (controlSource === 'anndata' && !studyFile)} onclick={run}>Run prediction</Button>
            {#if activeJob}<Button variant="secondary" onclick={() => goto('/jobs')}>Progress and cancellation</Button>{/if}
          </div>
        {/if}
        {#if error}<p role="alert" class="text-sm text-red-600">{error}</p>{/if}
      </div>
    </Card>
    {#if runs.length}
      <label for="cellgemma-history">Saved predictions</label>
      <Select id="cellgemma-history" value={selectedRunId ?? ''}
        options={runs.map(run => ({ value: run.id, label: `${run.label} · ${new Date(run.startedAt).toLocaleString()}` }))}
        onchange={value => (selectedRunId = value)} />
    {/if}
    {#if selectedRun}
      {#if selectedRun.error}<p role="alert" class="text-sm text-red-600">{selectedRun.error}</p>{/if}
      {#if loadedOutput}<ToolResultView output={loadedOutput} outputFiles={selectedRun.outputFiles ?? []} />{/if}
      <RunRecord runId={selectedRun.id} />
    {/if}
  </div>
</PageContent>
