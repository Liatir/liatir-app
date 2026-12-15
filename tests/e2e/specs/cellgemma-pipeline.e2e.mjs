import { navigateSidebar, openSandboxWorkspace, reloadLiatirApp, waitForLiatirBridge } from '../support/liatir-app.mjs';

const pipelineId = 'e2e-cellgemma-ranked-output';
const workspaceId = '__test__';

export const tests = [{
  name: 'refuses a saved numerical CellGemma binding before spawning a ranked-only run',
  async run({ browser, expect }) {
    await waitForLiatirBridge(browser);
    await browser.execute(async ({ pipelineId, workspaceId }) => {
      const prediction = {
        id: 'ranked', type: 'tool', position: { x: 120, y: 120 },
        data: {
          stepId: 'ai-cellular-perturbation-prediction',
          inputs: { modelId: 'google-cellgemma-e4b', referenceProfileId: 'tahoe-a549@1',
            mode: 'ranked', studyFile: 'fixture.json', sampleId: '95_006_105-lib_1873' },
        },
      };
      const consumer = {
        id: 'consumer', type: 'variable', position: { x: 450, y: 120 },
        data: { varType: 'string', value: '@pipe:ranked:predictedExpression' },
      };
      const saved = [{
        id: pipelineId, name: 'CellGemma ranked pipeline', updatedAt: Date.now(),
        nodes: [prediction, consumer],
        edges: [{ id: 'ranked-to-consumer', source: 'ranked', target: 'consumer',
          sourceHandle: 'output', targetHandle: 'input' }],
      }];
      await window.Liatir.invoke('lia_app_write_text', {
        rel: `workspaces/${workspaceId}/pipeline-workspace.json`,
        content: JSON.stringify({ saved, runtime: [] }), createDirs: true,
      });
    }, { pipelineId, workspaceId });
    await reloadLiatirApp(browser);
    await openSandboxWorkspace(browser);
    await navigateSidebar(browser, '/pipelines');
    const open = await browser.$(`[data-pipeline-id="${pipelineId}"] [data-testid="pipeline-card-open"]`);
    await open.waitForDisplayed({ timeout: 20_000 });
    await open.click();
    const run = await browser.$('[data-testid="pipeline-run-button"]');
    await run.waitForDisplayed({ timeout: 20_000 });
    await run.click();
    await browser.waitUntil(() => browser.execute(() => document.body.textContent.includes(
      'Predicted expression is unavailable with the selected inputs in Cellular Perturbation Prediction.',
    )), { timeout: 10_000 });
    const runningJobs = await browser.execute(async (id) => {
      const jobs = await window.Liatir.invoke('lia_jobs_list', { workspaceId: id });
      return jobs.filter(job => job.metadata?.toolId === 'ai-cellular-perturbation-prediction').length;
    }, workspaceId);
    expect(runningJobs).toBe(0);
  },
}];
