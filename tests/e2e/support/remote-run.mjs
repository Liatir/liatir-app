/** Drives the app in the remote-run tests. */
import fs from 'node:fs';
import path from 'node:path';

import { chooseAppSelectOption, navigateSidebar, openSandboxWorkspace, reloadLiatirApp, waitForLiatirBridge } from './liatir-app.mjs';
import { SERVER, pluginRunsOnServer, startSsh, stopSsh } from './remote-server.mjs';

const PLUGIN_ID = 'e2e-remote-run-plugin';

/**
 * The pipelines of the test Plugin. Each is run once, so its Result is the only one it has. The
 * numbers are how long it waits, in milliseconds; the ones that tests look for on the server differ,
 * to tell them apart there.
 */
const DELAYS = {
  refused: 0,
  finished: 0,
  stopped: 300_000,
  disconnected: 30_000,
  resumed: 40_000,
};

function pipeline(id, nodes, edges = []) {
  return { id, name: `Remote ${id}`, nodes, edges, updatedAt: Date.now() };
}

function step(id, x, stepId, label, inputs) {
  return { id, type: 'tool', position: { x, y: 140 }, data: { stepId, label, inputs } };
}

/** Puts the test Plugin and the pipelines in the app. `reads` is the file the real tools analyze. */
export async function seedApp(browser, { plugin, sample, reads }) {
  await waitForLiatirBridge(browser);
  const saved = [
    ...Object.entries(DELAYS).map(([id, delayMs]) => pipeline(id, [
      step('plugin-step', 160, `plugin:${PLUGIN_ID}`, 'Remote Run Plugin', { sample, delayMs: String(delayMs) }),
    ])),
    pipeline('analysis', [
      step('trim', 160, 'fastp', 'Trim', { r1: reads }),
      step('count', 480, 'seqkit-stats', 'Count', { inputFile: '@pipe:trim:trimmedR1' }),
    ], [{ id: 'trim-to-count', source: 'trim', sourceHandle: 'trimmedR1', target: 'count', targetHandle: 'inputFile' }]),
  ];
  const { id, name, nodes, edges } = saved[0];
  await browser.execute(async (path, pluginId, pipelines) => {
    const write = (rel, value) => window.Liatir.invoke('lia_app_write_text', { rel, content: JSON.stringify(value), createDirs: true });
    const manifest = await window.Liatir.invoke('lia_liatir_read_manifest', { path });
    await write('plugins/catalog-v1.json', {
      plugins: [{
        id: pluginId,
        name: manifest.name,
        version: manifest.version,
        description: '',
        category: 'Testing',
        tags: [],
        runtime: manifest.runtime,
        path,
        inputSchema: manifest.inputSchema,
        outputSchema: manifest.outputSchema,
        addedAt: Date.now(),
      }],
      migratedSources: [],
    });
    await write('workspaces/__test__/pipeline-workspace.json', pipelines);
  }, plugin, PLUGIN_ID, { current: { id, name, nodes, edges }, saved, runtime: [] });
  await reloadLiatirApp(browser);
  await openSandboxWorkspace(browser);
}

export async function readAppJson(browser, rel) {
  return browser.execute(async (file) => {
    if (!await window.Liatir.invoke('lia_app_exists', { rel: file })) return null;
    return JSON.parse(await window.Liatir.invoke('lia_app_read_text', { rel: file }));
  }, rel);
}

/** Opens a pipeline, chooses the server and runs it there. */
export async function runOnServer(browser, pipelineId) {
  await navigateSidebar(browser, '/pipelines');
  const open = `[data-testid="pipeline-card"][data-pipeline-id="${pipelineId}"] [data-testid="pipeline-card-open"]`;
  await (await browser.$(open)).waitForDisplayed();
  await browser.execute((selector) => document.querySelector(selector).click(), open);
  await (await browser.$(`[data-testid="pipeline-editor"][data-pipeline-id="${pipelineId}"]`)).waitForDisplayed();
  const [server] = await readAppJson(browser, 'servers.json');
  await chooseAppSelectOption(browser, '[data-testid="pipeline-run-on"]', server.id);
  const run = await browser.$('[data-testid="pipeline-run-button"]');
  await browser.waitUntil(() => run.isEnabled(), { timeoutMsg: `${pipelineId} cannot be run` });
  await run.click();
}

/** What the pipeline page says about the run on the server. */
export async function waitForNews(browser, pattern, timeout = 60_000) {
  let text = '';
  await browser.waitUntil(async () => {
    text = await browser.execute(() => document.querySelector('[data-testid="pipeline-server-run"]')?.textContent ?? '');
    return pattern.test(text);
  }, { timeout, timeoutMsg: `The pipeline page never said ${pattern}` })
    .catch((error) => { throw new Error(`${error.message}. It says: ${text.trim() || 'nothing'}`); });
}

async function readResult(browser, pipelineId) {
  const results = await readAppJson(browser, 'workspaces/__test__/analysis-runs/index.json') ?? [];
  return results.find((result) => result.params?.pipelineId === pipelineId);
}

/** Waits until the pipeline's Plugin runs on the server. */
export async function waitForPlugin(browser, pipelineId) {
  await browser.waitUntil(async () => {
    if (pluginRunsOnServer(DELAYS[pipelineId])) return true;
    const result = await readResult(browser, pipelineId);
    if (result) throw new Error(`the run already ended: ${result.error ?? result.status}`);
    return false;
  }, { timeout: 180_000, interval: 500, timeoutMsg: 'The Plugin never ran on the server' });
}

/** The files in the runs of this computer whose path ends so, with their sizes. */
export async function filesOfRuns(browser, ending) {
  const { data } = await browser.execute(() => window.Liatir.invoke('lia_fs_paths'));
  const runs = path.join(data, 'workspaces', '__test__', 'runs');
  if (!fs.existsSync(runs)) return [];
  return fs.readdirSync(runs, { recursive: true })
    .filter((file) => file.endsWith(ending))
    .map((file) => ({ path: path.join(runs, file), size: fs.statSync(path.join(runs, file)).size }));
}

/** Cuts the connection once `when` is true, calls `cut` while there is none, and restores it. */
export async function loseConnection(browser, when, cut) {
  await browser.waitUntil(when, { timeout: 300_000, timeoutMsg: 'The time to cut the connection never came' });
  stopSsh();
  try {
    await cut();
  } finally {
    startSsh();
  }
}

/** The Result of a pipeline, once there is one. */
export async function waitForResult(browser, pipelineId, timeout = 180_000) {
  let result;
  await browser.waitUntil(async () => {
    result = await readResult(browser, pipelineId);
    return Boolean(result);
  }, { timeout, interval: 500, timeoutMsg: `${pipelineId} on ${SERVER.name} left no Result` });
  return result;
}
