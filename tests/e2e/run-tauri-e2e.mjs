import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect } from 'expect';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { cleanupTestArtifacts } from '../support/artifact-cleanup.mjs';
import { headlessWebKitEnvironment, prepareTauriTestEnvironment } from './support/tauri-process.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const appBinaryCandidates = process.platform === 'darwin'
  ? [
      path.join(rootDir, 'src-tauri', 'target', 'debug', 'bundle', 'macos', 'Liatir.app', 'Contents', 'MacOS', 'Liatir'),
      path.join(rootDir, 'src-tauri', 'target', 'debug', 'bundle', 'macos', 'Liatir.app', 'Contents', 'MacOS', 'liatir'),
      path.join(rootDir, 'src-tauri', 'target', 'debug', 'liatir'),
    ]
  : [path.join(rootDir, 'src-tauri', 'target', 'debug', process.platform === 'win32' ? 'liatir.exe' : 'liatir')];
const appBinary = process.env.LIATIR_TAURI_APP
  ?? appBinaryCandidates.find((candidate) => fs.existsSync(candidate))
  ?? appBinaryCandidates[0];
const artifactsDir = path.join(rootDir, 'tests', '.artifacts');
// Windows enforces the 260-character MAX_PATH for anything that has not opted into long paths, and
// the box's own Python has not. A Runtime Box carries a deep tree — transformers alone ships
// `utils/dummy_essentia_and_librosa_and_pretty_midi_and_scipy_and_torch_objects.py`, 115 characters
// from the box root — and the app adds 84 more for its data directory and staging. That leaves
// about sixty for the home, which is why this sits at the root of the temp drive rather than under
// it: `%TEMP%` alone is 33 characters, and the AppData nesting Windows requires costs 31 more.
//
// The isolated home has been the whole budget twice. Inside the checkout it failed the scGPT
// Windows self-test with a bare ModuleNotFoundError (run 31320714202); under `%TEMP%` it left
// transformers unimportable and failed Geneformer Windows CUDA (run 31336647075), because Rust
// extracts through verbatim paths and writes the file happily while Python cannot open it.
//
// Every other platform keeps the home beside the rest of the artifacts, where cleanup prunes it.
// The security lifecycle uses a temporary override for two consecutive app processes. Keep that
// escape hatch under a test-owned temporary root so a typo cannot point the test app at a real home.
const testHomeOverride = process.env.LIATIR_E2E_TEST_HOME_OVERRIDE
  ? path.resolve(process.env.LIATIR_E2E_TEST_HOME_OVERRIDE)
  : null;
if (testHomeOverride) {
  const allowedRoots = [path.resolve(os.tmpdir()), path.resolve(artifactsDir, 'home')];
  const isTestOwned = allowedRoots.some((root) => {
    const relative = path.relative(root, testHomeOverride);
    return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
  });
  if (!isTestOwned) throw new Error(`LIATIR_E2E_TEST_HOME_OVERRIDE must be inside a test temporary root: ${testHomeOverride}`);
}
// The app as the Microsoft Store installs it (`scripts/install-store-test-package.mjs`). Windows keeps
// a packaged app's writes apart only in its user's real AppData, so it runs with the machine's own
// profile, never an isolated one: what the package hides from other programs stays hidden from the
// tests too. The profile of a GitHub machine, which is thrown away afterwards, and no other.
const packageFamily = process.env.LIATIR_E2E_PACKAGE_FAMILY || null;
if (packageFamily && process.env.RUNNER_ENVIRONMENT !== 'github-hosted') {
  throw new Error('The packaged app runs with the real profile of the machine, so only on a GitHub machine.');
}
const testHome = packageFamily ? os.homedir() : testHomeOverride ?? (process.platform === 'win32'
  ? path.join(path.parse(os.tmpdir()).root, `lt-${process.pid}`)
  : path.join(artifactsDir, 'home', `${Date.now()}-${process.pid}`));
const logDir = path.join(artifactsDir, 'tauri-logs');
const screenshotDir = path.join(artifactsDir, 'screenshots');
const baselineDir = path.join(rootDir, 'tests', 'e2e', '__snapshots__');
const diffDir = path.join(artifactsDir, 'visual-diffs');
const embeddedPort = Number(process.env.TAURI_WEBDRIVER_PORT ?? 4445);
const baseUrl = `http://127.0.0.1:${embeddedPort}`;
const elementKey = 'element-6066-11e4-a52e-4f735466cecf';
const traceLifecycle = process.env.LIATIR_E2E_TRACE === '1';

cleanupTestArtifacts(rootDir);

for (const dir of [logDir, screenshotDir, baselineDir, diffDir]) {
  fs.mkdirSync(dir, { recursive: true });
}
const tauriEnvironment = packageFamily ? {} : prepareTauriTestEnvironment(testHome);
if (packageFamily) forgetPackagedAppData();
// Published to the specs, which assert the app writes under this isolated home rather than the
// developer's real profile. It is no longer a fixed path they can spell out.
process.env.LIATIR_E2E_TEST_HOME = testHome;

/**
 * Removes what the packaged app wrote before, as an isolated home starts empty. The app processes of
 * one test that share a home override share the app's files too: only the first starts from nothing.
 */
function forgetPackagedAppData() {
  if (testHomeOverride) {
    const marker = path.join(testHomeOverride, '.packaged-app-started');
    if (fs.existsSync(marker)) return;
    fs.mkdirSync(testHomeOverride, { recursive: true });
    fs.writeFileSync(marker, '');
  }
  const { identifier } = JSON.parse(fs.readFileSync(path.join(rootDir, 'src-tauri', 'tauri.conf.json'), 'utf8'));
  // What Windows kept apart for the package, and what reached the real folders.
  const packageCache = path.join(process.env.LOCALAPPDATA, 'Packages', packageFamily, 'LocalCache');
  const kept = fs.existsSync(packageCache) ? fs.readdirSync(packageCache).map((entry) => path.join(packageCache, entry)) : [];
  for (const directory of [...kept, path.join(process.env.APPDATA, identifier), path.join(process.env.LOCALAPPDATA, identifier)]) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'artifact';
}

function parseArgs(argv) {
  const options = {
    heavy: argv.includes('--heavy') || process.env.LIATIR_RUN_HEAVY_AI === '1',
    reportPath: process.env.LIATIR_E2E_REPORT ?? null,
    specs: [],
    updateSnapshots: argv.includes('--update-snapshots') || process.env.LIATIR_UPDATE_SNAPSHOTS === '1',
    visual: argv.includes('--visual') || process.env.LIATIR_VISUAL === '1',
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--visual' || arg === '--heavy' || arg === '--update-snapshots') continue;
    if (arg === '--report') {
      options.reportPath = path.resolve(rootDir, argv[++index]);
      continue;
    }
    if (arg.startsWith('--report=')) {
      options.reportPath = path.resolve(rootDir, arg.slice('--report='.length));
      continue;
    }
    options.specs.push(arg);
  }

  return {
    ...options,
    specs: options.specs,
  };
}

function resolveSpecs(specArgs, visual, heavy) {
  if (specArgs.length > 0) {
    return specArgs.map((spec) => path.resolve(rootDir, spec));
  }

  return fs.readdirSync(path.join(rootDir, 'tests', 'e2e', 'specs'))
    .filter((file) => file.endsWith('.e2e.mjs'))
    .filter((file) => visual || !file.startsWith('visual.'))
    .filter((file) => heavy || !file.startsWith('heavy.'))
    .sort()
    .map((file) => path.join(rootDir, 'tests', 'e2e', 'specs', file));
}

function startTauriApp() {
  // Not followed: the alias of a packaged app is a link that only starting a program can follow.
  if (!fs.lstatSync(appBinary, { throwIfNoEntry: false })) {
    throw new Error(`Tauri test binary was not found at ${appBinary}. Run npm run test:tauri:prepare first.`);
  }

  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  const logPath = path.join(logDir, `tauri-${runId}.log`);
  const logStream = fs.createWriteStream(logPath, { flags: 'a' });
  const child = spawn(appBinary, [], {
    cwd: rootDir,
    env: {
      ...process.env,
      ...tauriEnvironment,
      ...headlessWebKitEnvironment(),
      LIATIR_TEST_MODE: '1',
      NODE_ENV: 'test',
      RUST_BACKTRACE: process.env.RUST_BACKTRACE ?? '1',
      RUST_LOG: process.env.RUST_LOG ?? 'warn',
      TAURI_WEBDRIVER_PORT: String(embeddedPort),
      WDIO_EMBEDDED_SERVER: 'true',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Both native streams share one destination, which cleanup closes only after
  // the child has finished so the final panic lines cannot be truncated.
  child.stdout.pipe(logStream, { end: false });
  child.stderr.pipe(logStream, { end: false });

  const app = {
    child,
    closePromise: new Promise((resolve) => child.once('close', resolve)),
    logPath,
    logStream,
    spawnError: null,
    exitedAt: null,
  };
  // Recorded unconditionally: a wait that polls the app cannot tell a dead app from a slow one, and
  // release run 35163643418 learned the app had exited only when a 28-minute install wait ended.
  child.once('exit', () => { app.exitedAt = new Date().toISOString(); });
  child.once('error', (error) => {
    app.spawnError = error;
    if (traceLifecycle) {
      console.error(`[e2e ${new Date().toISOString()}] Tauri spawn error: ${error.message}`);
    }
  });

  if (traceLifecycle) {
    console.error(`[e2e ${new Date().toISOString()}] spawned Tauri pid=${child.pid ?? 'unknown'} port=${embeddedPort}`);
    child.once('exit', (code, signal) => {
      console.error(`[e2e ${new Date().toISOString()}] Tauri exited code=${code ?? 'none'} signal=${signal ?? 'none'}`);
    });
  }

  return app;
}

async function waitForWebDriver(app) {
  let lastError = null;
  let readySince = null;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (app.spawnError) {
      throw new Error(`Tauri app could not be started: ${app.spawnError.message}`, { cause: app.spawnError });
    }
    if (app.child.exitCode !== null) {
      throw new Error(`Tauri app exited before WebDriver became available with code ${app.child.exitCode}.`);
    }

    try {
      const response = await fetch(`${baseUrl}/status`);
      const payload = await response.json();
      if (response.ok && payload.value?.ready === true) {
        readySince ??= Date.now();
        // The embedded server can see the window just before WebKit finishes its first navigation.
        // Require two consecutive ready checks so the first script is not sent into that transition.
        if (Date.now() - readySince >= 500) return payload;
      } else {
        readySince = null;
        lastError = new Error(payload.value?.message ?? `WebDriver status returned ${response.status}`);
      }
    } catch (error) {
      readySince = null;
      lastError = error;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Timed out waiting for embedded WebDriver at ${baseUrl}/status: ${lastError?.message ?? 'unknown error'}`);
}

/**
 * Waits until the app's page answers a script. One sent while WebKit still replaces its first
 * document goes with that document and is never answered: on macOS the second app process of the
 * lifecycle suites waited on it until the suite timed out (run 48380387901). A short script timeout
 * makes that an error, and the next try reaches the page.
 */
async function waitForFirstDocument(browser) {
  await browser.request('POST', '/timeouts', { script: 5_000 });
  await browser.waitUntil(
    () => browser.execute(() => document.readyState === 'complete' && window.location.href !== 'about:blank'),
    { timeout: 60_000, interval: 250, timeoutMsg: 'The app page never answered a script' },
  );
}

async function createSession() {
  const response = await fetch(`${baseUrl}/session`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      capabilities: {
        alwaysMatch: { 'wdio:tauriServiceOptions': { windowLabel: 'main' } },
        firstMatch: [{}],
      },
    }),
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};

  if (!response.ok || !payload.value?.sessionId) {
    throw new Error(`Failed to create WebDriver session: ${response.status} ${text}`);
  }

  return {
    sessionId: payload.value.sessionId,
    capabilities: payload.value.capabilities ?? {},
  };
}

class WebDriverElement {
  constructor(client, selector, id = null) {
    this.client = client;
    this.selector = selector;
    this.id = id;
  }

  async resolveId() {
    if (this.id) return this.id;
    this.id = await this.client.findElementId(this.selector);
    return this.id;
  }

  async isExisting() {
    try {
      await this.resolveId();
      return true;
    } catch (error) {
      if (error.code === 'no such element') return false;
      throw error;
    }
  }

  async isDisplayed() {
    if (!(await this.isExisting())) return false;
    return this.client.request('GET', `/element/${await this.resolveId()}/displayed`);
  }

  async isEnabled() {
    if (!(await this.isExisting())) return false;
    return this.client.request('GET', `/element/${await this.resolveId()}/enabled`);
  }

  /**
   * Whether a checkbox, radio or option is selected.
   *
   * Reading `.checked` through `execute` would work too, but this is the standard WebDriver
   * endpoint and it keeps a spec's intent readable. An absent element reports `false` rather than
   * throwing, matching `isDisplayed` and `isEnabled`.
   */
  async isSelected() {
    if (!(await this.isExisting())) return false;
    return this.client.request('GET', `/element/${await this.resolveId()}/selected`);
  }

  async waitForDisplayed(options = {}) {
    await this.client.waitUntil(
      async () => this.isDisplayed(),
      {
        timeout: options.timeout ?? 20_000,
        timeoutMsg: options.timeoutMsg ?? `Element was not displayed: ${this.selector}`,
      },
    );
  }

  async click() {
    await this.client.request('POST', `/element/${await this.resolveId()}/click`, {});
  }

  async setValue(value) {
    const id = await this.resolveId();
    await this.client.request('POST', `/element/${id}/clear`, {});
    await this.client.request('POST', `/element/${id}/value`, {
      text: String(value),
      value: Array.from(String(value)),
    });
  }

  async getText() {
    return this.client.request('GET', `/element/${await this.resolveId()}/text`);
  }
}

class NativeWebDriverClient {
  constructor(session, app) {
    this.sessionId = session.sessionId;
    this.capabilities = session.capabilities;
    this.app = app;
  }

  /** Fails at once, with the exit and its time, when the app process is gone. */
  requireAppRunning() {
    const { child, exitedAt } = this.app;
    if (child.exitCode === null && child.signalCode === null) return;
    throw new Error(
      `The Liatir app exited at ${exitedAt ?? 'an unknown time'} with code ${child.exitCode ?? 'none'} and signal ${child.signalCode ?? 'none'}.`,
    );
  }

  async request(method, endpoint, body) {
    const requestStartedAt = Date.now();
    if (traceLifecycle) {
      console.error(`[e2e ${new Date().toISOString()}] WebDriver ${method} ${endpoint}`);
    }
    // A UI navigation (window.location.href = ...) unloads the current document, and on slower
    // Windows runners the in-flight WebDriver response can be dropped as the page tears down,
    // surfacing as a connection-level "fetch failed" even though the app and its embedded
    // WebDriver server stay up. Retry only that transient connection failure with a short backoff;
    // a real WebDriver protocol error comes back as a normal response and is thrown below, never
    // retried.
    const url = `${baseUrl}/session/${this.sessionId}${endpoint}`;
    const requestInit = {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    };
    const maxAttempts = 4;
    let response;
    for (let attempt = 1; ; attempt += 1) {
      try {
        response = await fetch(url, requestInit);
        break;
      } catch (error) {
        if (attempt >= maxAttempts) throw error;
        if (traceLifecycle) {
          console.error(`[e2e ${new Date().toISOString()}] transient WebDriver connection failure on ${method} ${endpoint} (attempt ${attempt}): ${error?.message ?? error}`);
        }
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
    const text = await response.text();
    const payload = text ? JSON.parse(text) : {};
    const value = payload.value;

    if (!response.ok || value?.error) {
      const error = new Error(value?.message ?? `WebDriver ${method} ${endpoint} failed with ${response.status}`);
      error.code = value?.error;
      throw error;
    }

    if (traceLifecycle) {
      console.error(`[e2e ${new Date().toISOString()}] WebDriver ${method} ${endpoint} completed in ${Date.now() - requestStartedAt}ms`);
    }

    return value;
  }

  async deleteSession() {
    await fetch(`${baseUrl}/session/${this.sessionId}`, { method: 'DELETE' }).catch(() => {});
  }

  async execute(scriptOrFn, ...args) {
    const script = typeof scriptOrFn === 'function'
      ? `return (${scriptOrFn.toString()}).apply(null, arguments)`
      : scriptOrFn;
    return this.request('POST', '/execute/sync', { script, args });
  }

  async findElementId(selector) {
    const result = await this.request('POST', '/element', {
      using: 'css selector',
      value: selector,
    });
    return result[elementKey] ?? result.ELEMENT;
  }

  async findElements(selector) {
    const result = await this.request('POST', '/elements', {
      using: 'css selector',
      value: selector,
    });
    return result.map((element) => new WebDriverElement(this, selector, element[elementKey] ?? element.ELEMENT));
  }

  async $(selector) {
    return new WebDriverElement(this, selector);
  }

  async $$(selector) {
    return this.findElements(selector);
  }

  async waitUntil(condition, options = {}) {
    const timeout = options.timeout ?? 20_000;
    const interval = options.interval ?? 100;
    const started = Date.now();
    let lastError = null;

    while (Date.now() - started <= timeout) {
      try {
        if (await condition()) return true;
      } catch (error) {
        lastError = error;
      }
      // A condition that throws is retried, which is right for a slow page and wrong for a dead app.
      this.requireAppRunning();
      await new Promise((resolve) => setTimeout(resolve, interval));
    }

    throw new Error(`${options.timeoutMsg ?? 'waitUntil condition failed'}${lastError ? `: ${lastError.message}` : ''}`);
  }

  async saveScreenshot(screenshotPath) {
    const base64 = await this.request('GET', '/screenshot');
    fs.writeFileSync(screenshotPath, Buffer.from(base64, 'base64'));
  }
}

async function captureScreenshot(browser, name) {
  const screenshotPath = path.join(screenshotDir, `${slugify(name)}.png`);
  await browser.saveScreenshot(screenshotPath);
  return screenshotPath;
}

async function compareScreenshot(browser, name, options = {}) {
  const threshold = Number(options.threshold ?? process.env.LIATIR_VISUAL_THRESHOLD ?? 0.01);
  const actualPath = await captureScreenshot(browser, name);
  const baselinePath = path.join(baselineDir, `${slugify(name)}.png`);
  const diffPath = path.join(diffDir, `${slugify(name)}.diff.png`);

  if (options.updateSnapshots) {
    fs.copyFileSync(actualPath, baselinePath);
    return { actualPath, baselinePath, baselineUpdated: true, diffRatio: 0 };
  }

  if (!fs.existsSync(baselinePath)) {
    throw new Error(
      `Visual baseline is missing for ${name}: ${baselinePath}. Run npm run test:visual:update to create it intentionally.`,
    );
  }

  const actual = PNG.sync.read(fs.readFileSync(actualPath));
  const baseline = PNG.sync.read(fs.readFileSync(baselinePath));

  if (actual.width !== baseline.width || actual.height !== baseline.height) {
    throw new Error(
      `Visual baseline size mismatch for ${name}: expected ${baseline.width}x${baseline.height}, got ${actual.width}x${actual.height}.`,
    );
  }

  const diff = new PNG({ width: actual.width, height: actual.height });
  const mismatch = pixelmatch(actual.data, baseline.data, diff.data, actual.width, actual.height, {
    threshold: 0.1,
  });
  const diffRatio = mismatch / (actual.width * actual.height);

  if (diffRatio > threshold) {
    fs.writeFileSync(diffPath, PNG.sync.write(diff));
    throw new Error(
      `Visual mismatch for ${name}: ${(diffRatio * 100).toFixed(2)}% changed, threshold ${(threshold * 100).toFixed(2)}%. Diff: ${diffPath}`,
    );
  }

  return { actualPath, baselinePath, diffRatio };
}

async function cleanup(browser, app) {
  if (browser) {
    try {
      await browser.deleteSession();
    } catch {
      // The session may already be gone after a failed startup.
    }
  }

  if (app?.child && app.child.exitCode === null) {
    app.child.kill('SIGTERM');
    await Promise.race([
      app.closePromise,
      new Promise((resolve) => setTimeout(resolve, 2_000)),
    ]);
    if (app.child.exitCode === null) app.child.kill('SIGKILL');
  }

  if (app?.closePromise) {
    await Promise.race([
      app.closePromise,
      new Promise((resolve) => setTimeout(resolve, 2_000)),
    ]);
  }
  if (app) await closeLogStream(app.logStream);
}

/** Flushes and closes the shared native-app log exactly once. */
async function closeLogStream(logStream) {
  if (!logStream || logStream.closed || logStream.destroyed) return;
  await new Promise((resolve, reject) => {
    logStream.once('error', reject);
    logStream.end(resolve);
  });
}

function missingRequiredEnv(test) {
  return (test.requiredEnv ?? []).filter((name) => !process.env[name]);
}

function writeE2EReport(reportPath, report) {
  if (!reportPath) return;
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
}

/** Returns a bounded native-app log tail so CI failures are actionable without uploading logs. */
function readTauriLogTail(logPath, maxBytes = 12 * 1024) {
  try {
    const log = fs.readFileSync(logPath);
    return log.subarray(Math.max(0, log.length - maxBytes)).toString('utf8').trim();
  } catch {
    return '';
  }
}

async function run() {
  const { heavy, reportPath, updateSnapshots, visual, specs: specArgs } = parseArgs(process.argv.slice(2));
  const specs = resolveSpecs(specArgs, visual, heavy);
  const app = startTauriApp();
  let browser = null;
  let failed = 0;
  let passed = 0;
  let skipped = 0;
  let harnessError = null;
  let startupCompleted = false;
  const runStartedAt = new Date();
  const results = [];

  const stop = async (exitCode) => {
    await cleanup(browser, app);
    process.exit(exitCode);
  };
  process.once('SIGINT', () => { void stop(130); });
  process.once('SIGTERM', () => { void stop(143); });

  try {
    await waitForWebDriver(app);
    const session = await createSession();
    browser = new NativeWebDriverClient(session, app);
    await waitForFirstDocument(browser);
    // Heavy Runtime Box Jobs (cold torch/scipy/anndata imports plus real inference) can exceed the
    // W3C default 30s script timeout, especially on slower Windows CPU runners, so a slow-but-
    // successful Job would be reported as "Script execution timed out". Raise the script timeout to
    // match the app-side Python job timeout (timeoutSeconds: 600) so the app's own limit governs.
    await browser.request('POST', '/timeouts', {
      script: Number(process.env.LIATIR_E2E_SCRIPT_TIMEOUT_MS) || 600_000,
    });
    startupCompleted = true;

    const context = {
      appLogPath: app.logPath,
      artifactsDir,
      baselineDir,
      browser,
      captureScreenshot,
      compareScreenshot: (client, name, options = {}) => compareScreenshot(client, name, {
        ...options,
        updateSnapshots,
      }),
      expect,
      rootDir,
      screenshotDir,
    };

    for (const specPath of specs) {
      const mod = await import(pathToFileURL(specPath).href);
      const tests = mod.tests ?? [];
      if (!Array.isArray(tests) || tests.length === 0) {
        throw new Error(`E2E spec ${specPath} does not export a non-empty tests array.`);
      }

      console.log(`\n${path.relative(rootDir, specPath)}`);
      for (const test of tests) {
        const testStartedAt = new Date();
        const requiredEnvMissing = missingRequiredEnv(test);
        if (test.heavy && !heavy) {
          skipped += 1;
          console.log(`  - ${test.name} ... skipped`);
          results.push({
            durationMs: 0,
            heavy: true,
            name: test.name,
            reason: 'Heavy test not enabled.',
            specPath: path.relative(rootDir, specPath),
            status: 'skipped',
          });
          continue;
        }
        if (requiredEnvMissing.length > 0) {
          skipped += 1;
          console.log(`  - ${test.name} ... skipped`);
          results.push({
            durationMs: 0,
            heavy: Boolean(test.heavy),
            name: test.name,
            reason: `Missing required environment variable${requiredEnvMissing.length === 1 ? '' : 's'}: ${requiredEnvMissing.join(', ')}`,
            specPath: path.relative(rootDir, specPath),
            status: 'skipped',
          });
          continue;
        }

        process.stdout.write(`  - ${test.name} ... `);
        try {
          await test.run(context);
          passed += 1;
          console.log('ok');
          results.push({
            durationMs: Date.now() - testStartedAt.getTime(),
            heavy: Boolean(test.heavy),
            name: test.name,
            specPath: path.relative(rootDir, specPath),
            status: 'passed',
          });
        } catch (error) {
          failed += 1;
          console.log('failed');
          const failureScreenshot = await captureScreenshot(browser, `failure-${test.name}`).catch(() => null);
          console.error(error?.stack ?? error);
          if (failureScreenshot) console.error(`Failure screenshot: ${failureScreenshot}`);
          console.error(`Tauri log: ${app.logPath}`);
          console.error(`Tauri process: exitCode=${app.child.exitCode ?? 'running'}, signal=${app.child.signalCode ?? 'none'}`);
          const tauriLogTail = readTauriLogTail(app.logPath);
          if (tauriLogTail) console.error(`Tauri log tail (last 12 KiB):\n${tauriLogTail}`);
          results.push({
            durationMs: Date.now() - testStartedAt.getTime(),
            error: error?.stack ?? String(error),
            failureScreenshot,
            heavy: Boolean(test.heavy),
            name: test.name,
            specPath: path.relative(rootDir, specPath),
            status: 'failed',
          });
        }
      }
    }
  } catch (error) {
    harnessError = error;
    failed += 1;
  } finally {
    await cleanup(browser, app);
  }

  if (harnessError) {
    const tauriLogTail = readTauriLogTail(app.logPath);
    results.push({
      durationMs: Date.now() - runStartedAt.getTime(),
      error: harnessError?.stack ?? String(harnessError),
      heavy,
      name: startupCompleted ? 'E2E harness' : 'Native app startup',
      nativeLogTail: tauriLogTail || null,
      specPath: '<runner>',
      status: 'failed',
    });
    if (!startupCompleted) {
      console.error('Tauri startup failed before WebDriver became available.');
    }
    console.error(harnessError?.stack ?? harnessError);
    console.error(`Tauri log: ${app.logPath}`);
    console.error(`Tauri process: exitCode=${app.child.exitCode ?? 'running'}, signal=${app.child.signalCode ?? 'none'}`);
    if (tauriLogTail) console.error(`Tauri log tail (last 12 KiB):\n${tauriLogTail}`);
  }

  const runFinishedAt = new Date();
  writeE2EReport(reportPath, {
    appLogPath: app.logPath,
    artifactsDir,
    heavy,
    specs: specs.map((spec) => path.relative(rootDir, spec)),
    startedAt: runStartedAt.toISOString(),
    finishedAt: runFinishedAt.toISOString(),
    summary: {
      durationMs: runFinishedAt.getTime() - runStartedAt.getTime(),
      failed,
      passed,
      skipped,
      total: passed + failed + skipped,
    },
    tests: results,
    visual,
  });

  console.log(`\nE2E result: ${passed} passed, ${failed} failed, ${skipped} skipped.`);
  if (reportPath) console.log(`E2E report: ${reportPath}`);
  if (failed > 0) process.exit(1);
}

run().catch((error) => {
  console.error(error?.stack ?? error);
  process.exit(1);
});
