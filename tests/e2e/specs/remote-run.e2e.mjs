/**
 * Pipelines run on a server, driven end to end through the real app
 * (`scripts/run-remote-run-e2e.mjs`). The last case leaves a run going on the server when the app
 * closes, for `remote-run-resume.e2e.mjs`.
 */
import fs from 'node:fs';

import { navigateInApp, navigateSidebar, setAppInputValue } from '../support/liatir-app.mjs';
import { readAppJson, runOnServer, seedApp, waitForNews, waitForResult } from '../support/remote-run.mjs';
import {
  SERVER,
  filesOnServer,
  importPluginOnServer,
  pluginRunsOnServer,
  readOnServer,
  startSsh,
  stopSsh,
} from '../support/remote-server.mjs';

const requiredEnv = ['LIATIR_REMOTE_E2E_PASSWORD', 'LIATIR_REMOTE_E2E_PLUGIN', 'LIATIR_REMOTE_E2E_SAMPLE'];
const { LIATIR_REMOTE_E2E_PASSWORD: password, LIATIR_REMOTE_E2E_PLUGIN: plugin, LIATIR_REMOTE_E2E_SAMPLE: sample } = process.env;

const pluginStarts = (browser) => browser.waitUntil(pluginRunsOnServer, {
  timeout: 120_000,
  interval: 500,
  timeoutMsg: 'The Plugin never ran on the server',
});

export const tests = [
  {
    name: 'adds a server with its password, and does not keep the password',
    requiredEnv,
    async run({ browser, expect }) {
      await seedApp(browser, plugin, sample);
      await navigateInApp(browser, '/settings');
      const add = await browser.$('[data-testid="server-add"]');
      await add.waitForDisplayed();
      await setAppInputValue(browser, '[data-testid="server-name"]', SERVER.name);
      await setAppInputValue(browser, '[data-testid="server-address"]', SERVER.address);
      await setAppInputValue(browser, '[data-testid="server-user"]', SERVER.user);
      await add.click();
      await (await browser.$('[data-testid="server-password"]')).waitForDisplayed({ timeout: 60_000 });

      await setAppInputValue(browser, '[data-testid="server-password"]', 'not the password');
      await add.click();
      await (await browser.$('[data-testid="server-error"]')).waitForDisplayed({ timeout: 60_000 });
      expect(await readAppJson(browser, 'servers.json')).toBeNull();

      await setAppInputValue(browser, '[data-testid="server-password"]', password);
      await add.click();
      const added = await browser.$('[data-testid="server-item"]');
      await added.waitForDisplayed({ timeout: 60_000 });
      expect(await added.getText()).toContain(SERVER.name);
      const servers = await readAppJson(browser, 'servers.json');
      expect(servers).toEqual([{ id: expect.any(String), name: SERVER.name, user: SERVER.user, host: '127.0.0.1', port: 2222 }]);
      expect(readOnServer('.ssh/authorized_keys')).toContain('ssh-ed25519');
    },
  },
  {
    name: 'refuses a pipeline whose Plugin the server lacks, before it copies its files',
    requiredEnv,
    async run({ browser, expect }) {
      await runOnServer(browser, 'refused');
      const result = await waitForResult(browser, 'refused');
      expect(result.status).toBe('error');
      expect(result.error).toContain('The server does not have the Plugin "Remote Run Plugin", version 1.0.0');
      expect(filesOnServer()).toEqual([]);
    },
  },
  {
    name: 'runs a pipeline on the server with a file of this computer, and brings its Result back',
    requiredEnv,
    async run({ browser, expect }) {
      importPluginOnServer();
      await runOnServer(browser, 'finished');
      const result = await waitForResult(browser, 'finished');
      expect(result.error).toBeNull();
      expect(result.status).toBe('done');
      expect(result.execution.server.name).toBe(SERVER.name);
      const report = result.outputFiles.find((file) => file.path.endsWith('.json'));
      expect(report.path.startsWith(process.env.LIATIR_E2E_TEST_HOME)).toBe(true);
      expect(JSON.parse(fs.readFileSync(report.path, 'utf8'))).toEqual({
        user: SERVER.user,
        sample: fs.readFileSync(sample, 'utf8'),
      });

      await navigateInApp(browser, `/results?run=${result.id}`);
      const summary = await browser.$('[data-testid="result-summary"]');
      await summary.waitForDisplayed();
      expect(await summary.getText()).toContain(`on ${SERVER.name}`);
    },
  },
  {
    name: 'stops a run on the server',
    requiredEnv,
    async run({ browser, expect }) {
      await runOnServer(browser, 'stopped');
      await pluginStarts(browser);
      await (await browser.$('[data-testid="pipeline-server-run-stop"]')).click();
      const result = await waitForResult(browser, 'stopped');
      expect(result.status).toBe('cancelled');
      await browser.waitUntil(() => !pluginRunsOnServer(), { timeoutMsg: 'The Plugin went on on the server' });
    },
  },
  {
    name: 'brings the Result back after the connection was lost',
    requiredEnv,
    async run({ browser, expect }) {
      await runOnServer(browser, 'disconnected');
      await pluginStarts(browser);
      stopSsh();
      try {
        await waitForNews(browser, /Lost the connection/);
      } finally {
        startSsh();
      }
      const result = await waitForResult(browser, 'disconnected');
      expect(result.error).toBeNull();
      expect(result.status).toBe('done');
    },
  },
  {
    name: 'starts a run that the app will not wait for',
    requiredEnv,
    async run({ browser }) {
      await runOnServer(browser, 'resumed');
      await pluginStarts(browser);
      await waitForNews(browser, /Running on/);
      await navigateSidebar(browser, '/results');
    },
  },
];
