#!/usr/bin/env node

/**
 * Pipelines run on a server, end to end, on Linux: the app, driven as a person drives it, sends
 * pipelines to a server over SSH and brings their Results back
 * (`tests/e2e/specs/remote-run.e2e.mjs`). One machine is both: the server is a second user of it
 * (`tests/e2e/support/remote-server.mjs`). The app is closed while a run goes on there, and started
 * again after it ended.
 *
 * It makes a user and an SSH service as root, so it runs only on a GitHub machine, which is thrown
 * away afterwards (`.github/workflows/command-line.yml`).
 */

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createServer, pluginRunsOnServer } from '../tests/e2e/support/remote-server.mjs';

if (process.platform !== 'linux' || process.env.GITHUB_ACTIONS !== 'true') {
  throw new Error('This suite adds a user and an SSH service to the machine, so it runs only on GitHub.');
}

const ROOT = path.resolve(import.meta.dirname, '..');
const SPECS = path.join(ROOT, 'tests', 'e2e', 'specs');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'liatir-remote-e2e-'));
const sample = path.join(work, 'sample one.txt');
fs.writeFileSync(sample, 'only the computer of the app has this file\n');
const plugin = buildPlugin();
const password = randomUUID();

const environment = {
  ...process.env,
  LIATIR_E2E_TEST_HOME_OVERRIDE: path.join(work, 'home'),
  LIATIR_REMOTE_E2E_PASSWORD: password,
  LIATIR_REMOTE_E2E_PLUGIN: plugin,
  LIATIR_REMOTE_E2E_SAMPLE: sample,
  // The server's Liatir is a test build too, and listens on the usual port.
  TAURI_WEBDRIVER_PORT: '4455',
};

function buildPlugin() {
  const source = path.join(work, 'plugin');
  fs.cpSync(path.join(ROOT, 'tests', 'fixtures', 'remote-run-plugin'), source, { recursive: true });
  execFileSync('node', [path.join(ROOT, 'packages', 'liatir-cli', 'dist', 'cli.js'), 'build'], { cwd: source, stdio: 'pipe' });
  return path.join(source, '.liatir', 'remote-run-plugin.lia');
}

function runSpec(spec) {
  execFileSync('node', [path.join(ROOT, 'tests', 'e2e', 'run-tauri-e2e.mjs'), path.join(SPECS, spec)], {
    cwd: ROOT,
    env: environment,
    stdio: 'inherit',
  });
}

createServer({ binary: path.join(ROOT, 'src-tauri', 'target', 'debug', 'liatir'), plugin, password });
runSpec('remote-run.e2e.mjs');
const deadline = Date.now() + 120_000;
while (pluginRunsOnServer()) {
  if (Date.now() > deadline) throw new Error('The run the app left on the server never ended.');
  await new Promise((resolve) => setTimeout(resolve, 500));
}
runSpec('remote-run-resume.e2e.mjs');
