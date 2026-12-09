/**
 * Pipelines run on a server, driven end to end through the real app
 * (`scripts/run-remote-run-e2e.mjs`). The last case leaves a run going on the server when the app
 * closes, for `remote-run-resume.e2e.mjs`.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';

import { navigateInApp, navigateSidebar, readDataJson, setAppInputValue } from '../support/liatir-app.mjs';
import {
  filesOfRuns,
  loseConnection,
  readAppJson,
  runOnServer,
  seedApp,
  waitForNews,
  waitForPlugin,
  waitForResult,
} from '../support/remote-run.mjs';
import {
  SERVER,
  fileOnServer,
  filesOnServer,
  importPluginOnServer,
  pluginRunsOnServer,
  readOnServer,
} from '../support/remote-server.mjs';
import { comparablePath, isolatedTestHome } from '../support/tauri-process.mjs';

const requiredEnv = ['LIATIR_REMOTE_E2E'];
/** What `scripts/run-remote-run-e2e.mjs` made for these tests. */
const { password, plugin, sample, reads, readCount } = JSON.parse(process.env.LIATIR_REMOTE_E2E ?? '{}');

/** The SHA-256 of a compressed file, and how many lines it holds. */
async function readGzip(file) {
  const hash = createHash('sha256');
  let lines = 0;
  await pipeline(
    fs.createReadStream(file),
    async function* (chunks) {
      for await (const chunk of chunks) {
        hash.update(chunk);
        yield chunk;
      }
    },
    createGunzip(),
    async (chunks) => {
      for await (const chunk of chunks) {
        for (let at = chunk.indexOf(10); at >= 0; at = chunk.indexOf(10, at + 1)) lines += 1;
      }
    },
  );
  return { lines, sha256: hash.digest('hex') };
}

export const tests = [
  {
    name: 'adds a server with its password, and does not keep the password',
    requiredEnv,
    async run({ browser, expect }) {
      await seedApp(browser, { plugin, sample, reads });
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
      expect(comparablePath(report.path)).toContain(isolatedTestHome());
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
    name: 'analyzes a large file with real tools, though the connection is lost while it is copied there and back',
    requiredEnv,
    async run({ browser, expect }) {
      await runOnServer(browser, 'analysis');
      await loseConnection(browser, () => filesOnServer().some((name) => name.endsWith('.part')), async () => {
        expect(filesOnServer()).not.toContain(path.basename(reads));
        await waitForNews(browser, /Lost the connection/);
      });

      let trimmed;
      // In a virtual machine on a Mac of GitHub the analysis took 8 minutes, and on a slower Mac of the
      // same kind more than 15 (2026-12-09).
      await waitForNews(browser, /Copying the results from/, 1_800_000);
      await loseConnection(browser, async () => {
        [trimmed] = await filesOfRuns(browser, '.fastq.gz');
        return trimmed?.size > 0;
      }, async () => {
        [trimmed] = await filesOfRuns(browser, '.fastq.gz');
        expect(trimmed.size).toBeLessThan(fileOnServer(path.basename(trimmed.path)).size);
      });

      const result = await waitForResult(browser, 'analysis', 600_000);
      expect(result.error).toBeNull();
      expect(result.status).toBe('done');
      const output = result.outputFiles.find((file) => file.path.endsWith('.fastq.gz'));
      expect(path.resolve(output.path)).toBe(path.resolve(trimmed.path));
      const { lines, sha256 } = await readGzip(output.path);
      expect(sha256).toBe(fileOnServer(path.basename(output.path)).sha256);
      expect(lines).toBe(4 * readCount);
      const shown = JSON.stringify(await readDataJson(browser, `workspaces/__test__/runs/${result.id}/result.json`));
      expect(shown).toContain(readCount.toLocaleString('en-US'));
    },
  },
  {
    name: 'stops a run on the server',
    requiredEnv,
    async run({ browser, expect }) {
      await runOnServer(browser, 'stopped');
      await waitForPlugin(browser, 'stopped');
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
      await waitForPlugin(browser, 'disconnected');
      await loseConnection(browser, () => true, () => waitForNews(browser, /Lost the connection/));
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
      await waitForPlugin(browser, 'resumed');
      await waitForNews(browser, /Running on/);
      await navigateSidebar(browser, '/results');
    },
  },
];
