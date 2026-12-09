#!/usr/bin/env node

/**
 * Pipelines run on a server, end to end: the app, on Linux, Windows or macOS and driven as a person
 * drives it, sends pipelines to a Linux server over SSH and brings their Results back
 * (`tests/e2e/specs/remote-run.e2e.mjs`). One computer is both (`tests/e2e/support/remote-server.mjs`).
 * The app is closed while a run goes on there, and started again after it ended.
 *
 * It makes a user and an SSH service as root, so it runs only on a GitHub machine, which is thrown
 * away afterwards (`.github/workflows/command-line.yml`).
 */

import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createServer, pluginRunsOnServer } from '../tests/e2e/support/remote-server.mjs';

if (process.env.GITHUB_ACTIONS !== 'true') {
  throw new Error('This suite adds a user and an SSH service to the machine, so it runs only on GitHub.');
}

const ROOT = path.resolve(import.meta.dirname, '..');
const SPECS = path.join(ROOT, 'tests', 'e2e', 'specs');
// On Windows the folder for temporary files goes by a short name, which the app does not use.
if (process.platform === 'win32') process.env.TEMP = process.env.TMP = fs.realpathSync.native(os.tmpdir());
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'liatir-remote-e2e-'));
const sample = path.join(work, 'sample one.txt');
fs.writeFileSync(sample, 'only the computer of the app has this file\n');
const reads = path.join(work, 'reads.fastq');
const readCount = writeReads(reads);
const plugin = buildPlugin();
const password = randomUUID();

const environment = {
  ...process.env,
  ...installedApp(),
  LIATIR_E2E_TEST_HOME_OVERRIDE: path.join(work, 'home'),
  LIATIR_REMOTE_E2E: JSON.stringify({ password, plugin, sample, reads, readCount }),
};

/**
 * Writes about 1 GB of sequencing reads, so that copying them, and what becomes of them, takes a
 * while. Returns how many. The same ones come again and again, too far apart to compress.
 */
function writeReads(file) {
  const perBlock = 20_000;
  const blocks = 250;
  const block = Array.from({ length: perBlock }, (_, index) => {
    const random = randomBytes(200);
    const bases = Array.from(random.subarray(0, 100), (byte) => 'ACGT'[byte % 4]).join('');
    const qualities = Array.from(random.subarray(100), (byte) => String.fromCharCode(33 + 20 + (byte % 21))).join('');
    return `@read${index}\n${bases}\n+\n${qualities}\n`;
  }).join('');
  const output = fs.openSync(file, 'w');
  for (let count = 0; count < blocks; count += 1) fs.writeSync(output, block);
  fs.closeSync(output);
  return perBlock * blocks;
}

function buildPlugin() {
  const source = path.join(work, 'plugin');
  fs.cpSync(path.join(ROOT, 'tests', 'fixtures', 'remote-run-plugin'), source, { recursive: true });
  execFileSync('node', [path.join(ROOT, 'packages', 'liatir-cli', 'dist', 'cli.js'), 'build'], { cwd: source, stdio: 'pipe' });
  return path.join(source, '.liatir', 'remote-run-plugin.lia');
}

/**
 * On Windows, the app in a folder with a space in its name, as where programs are: `ssh` starts it.
 * One installed from its package already is (`scripts/install-store-test-package.mjs`).
 */
function installedApp() {
  if (process.platform !== 'win32' || process.env.LIATIR_E2E_PACKAGE_FAMILY) return {};
  const app = path.join(work, 'Program Files', 'liatir.exe');
  fs.mkdirSync(path.dirname(app));
  fs.copyFileSync(path.join(ROOT, 'src-tauri', 'target', 'debug', 'liatir.exe'), app);
  return { LIATIR_TAURI_APP: app };
}

function runSpec(spec) {
  execFileSync('node', [path.join(ROOT, 'tests', 'e2e', 'run-tauri-e2e.mjs'), path.join(SPECS, spec)], {
    cwd: ROOT,
    env: environment,
    stdio: 'inherit',
  });
}

createServer({ plugin, password });
runSpec('remote-run.e2e.mjs');
const deadline = Date.now() + 120_000;
while (pluginRunsOnServer()) {
  if (Date.now() > deadline) throw new Error('The run the app left on the server never ended.');
  await new Promise((resolve) => setTimeout(resolve, 500));
}
runSpec('remote-run-resume.e2e.mjs');
