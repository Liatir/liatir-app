#!/usr/bin/env node

/**
 * The `liatir` command line, end to end, on Linux: every command and error case of
 * `docs/command-line/`, against the compiled debug binary, as cron runs it.
 *
 * Each command runs with no display, so the background Liatir must start its own Xvfb, and with only
 * `PATH` and an isolated `HOME` in its environment: no session bus, no runtime directory. After each
 * one the suite checks the exit status and output the guide documents, that standard error holds
 * nothing but Liatir's own messages, and that no background Liatir, Xvfb or D-Bus daemon outlives
 * it. Faults this caught before it existed: every status was 0, every run under cron left Xvfb and a
 * dbus-daemon running, Mesa's warnings filled the terminal, and the first command after boot lost
 * its display. Then several commands at once: the queue, the parallel-runs setting, the status, Ctrl+C
 * on one of them, another environment and another workspace.
 *
 * Under WSL2, WSLg mounts `/tmp/.X11-unix` read-only and Xvfb cannot create its socket, which no
 * server does. The suite then reruns itself in a private mount namespace with a writable one.
 *
 * Two runs do what the default one never does:
 * - `--models` runs `liatir models install`, which downloads: it installs the smallest Linux AI
 *   Model, about 0.8 GB, runs an AI Tool with it, then two at once, the second waiting for the first.
 * - `--xvfb-install` removes the system's Xvfb package and lets Liatir install it again, at its
 *   question and with `--install-xvfb`. It is for a disposable machine where sudo needs no password,
 *   such as a GitHub runner (`.github/workflows/command-line.yml`), and refuses to start elsewhere.
 *
 *   node scripts/run-command-line-e2e.mjs            (after `npm run test:tauri:prepare`)
 *   node scripts/run-command-line-e2e.mjs --models
 *   LIATIR_CLI_BINARY=/usr/bin/liatir node scripts/run-command-line-e2e.mjs
 */

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
// Resolved now: the commands run from the fixtures folder.
const BINARY = path.resolve(process.env.LIATIR_CLI_BINARY ?? path.join(ROOT, 'src-tauri', 'target', 'debug', 'liatir'));
const MODE = ['--models', '--xvfb-install'].find((flag) => process.argv.includes(flag)) ?? 'commands';

if (process.platform !== 'linux') {
  throw new Error('The command line runs on Linux only; this suite needs Linux.');
}
if (!fs.existsSync(BINARY)) {
  throw new Error(`No binary at ${BINARY}. Build it with \`npm run test:tauri:prepare\`.`);
}
if (MODE === '--xvfb-install' && spawnSync('sudo', ['-n', 'apt-get', '--version'], { stdio: 'ignore' }).status !== 0) {
  throw new Error('--xvfb-install removes and installs Xvfb with apt-get, and needs sudo without a password.');
}

if (!x11DirectoryWritable() && !process.env.LIATIR_CLI_E2E_PRIVATE_X11) {
  // The mount needs root inside a user namespace; the suite then runs as the ordinary user again.
  const { uid, gid } = os.userInfo();
  const result = spawnSync('unshare', [
    '--map-root-user', '--mount', 'sh', '-c',
    'mount -t tmpfs -o mode=1777 tmpfs /tmp/.X11-unix && exec unshare --user '
      + `--map-user=${uid} --map-group=${gid} "$0" "$@"`,
    process.execPath, ...process.argv.slice(1),
  ], { stdio: 'inherit', env: { ...process.env, LIATIR_CLI_E2E_PRIVATE_X11: '1' } });
  process.exit(result.status ?? 1);
}

function x11DirectoryWritable() {
  try {
    fs.accessSync('/tmp/.X11-unix', fs.constants.W_OK);
    return true;
  } catch (error) {
    return error.code === 'ENOENT';
  }
}

// ── Fixtures ────────────────────────────────────────────────────────────────

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'liatir-cli-e2e-'));
const home = path.join(work, 'home');
const data = path.join(work, 'data');
fs.mkdirSync(home);
fs.mkdirSync(data);
fs.writeFileSync(path.join(data, 'sample.fastq'), Array.from({ length: 200 }, (_, i) =>
  `@read${i}\n${'ACGT'.repeat(25)}\n+\n${'I'.repeat(100)}\n`).join(''));
fs.writeFileSync(path.join(data, 'broken.fastq'), 'this is not a FASTQ file\n');
fs.writeFileSync(path.join(data, 'fake.lia'), 'not a plugin\n');
for (const [file, name] of [['qc.json', 'Nightly QC'], ['weekly.json', 'Weekly QC']]) {
  fs.writeFileSync(path.join(data, file), JSON.stringify({
    name,
    nodes: [{ id: 'n1', type: 'tool', position: { x: 0, y: 0 }, data: { stepId: 'fastqc', inputs: {} } }],
    edges: [],
  }));
}
fs.writeFileSync(path.join(data, 'protein.fasta'), '>kras-fragment\nMTEYKLVVVGAGGVGKSALTIQLIQNHFVDEYDPTIEDSYRKQVVIDGETCLLDILDTAGQEEY\n');
const plugin = buildPlugin();

/** The Node Plugin the pipeline settlement tests use, built the way `lia build` builds any. */
function buildPlugin() {
  const source = path.join(work, 'plugin');
  fs.cpSync(path.join(ROOT, 'tests', 'fixtures', 'pipeline-settlement-plugin'), source, { recursive: true });
  execFileSync('node', [path.join(ROOT, 'packages', 'liatir-cli', 'dist', 'cli.js'), 'build'], { cwd: source, stdio: 'pipe' });
  return path.join(source, '.liatir', 'pipeline-settlement-plugin.lia');
}

// ── Running a command ───────────────────────────────────────────────────────

/** As cron runs it: no display, no session bus, nothing but a PATH and a HOME. */
const cronEnvironment = { PATH: process.env.PATH, HOME: home };

function liatir(args, { cwd = data, env = cronEnvironment, timeoutMs = 300_000 } = {}) {
  const result = spawnSync(BINARY, args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs });
  return { status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr };
}

/**
 * A command running beside others. `waitFor` resolves once its output matches; `ended` resolves to
 * what `liatir` returns once it exits.
 */
function startLiatir(args, { env = cronEnvironment } = {}) {
  const child = spawn(BINARY, args, { cwd: data, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const output = { stdout: '', stderr: '' };
  child.stdout.setEncoding('utf8').on('data', (text) => { output.stdout += text; });
  child.stderr.setEncoding('utf8').on('data', (text) => { output.stderr += text; });
  // Listened for from the start: a command that cannot start exits before anything else is awaited.
  const ended = once(child, 'close').then(([status, signal]) => ({ status, signal, ...output }));
  const waitFor = async (pattern, timeoutMs = 120_000) => {
    const deadline = Date.now() + timeoutMs;
    let done = false;
    void ended.then(() => { done = true; });
    while (!pattern.test(output.stdout)) {
      if (done || Date.now() > deadline) {
        throw new Error(`never printed ${pattern}:\n${output.stdout.trim()}\n${output.stderr.trim()}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  };
  return { child, ended, waitFor };
}

/** Lines on standard error that are not Liatir's own: library warnings, panics, crash reports. */
function strayErrors(stderr) {
  return stderr.split('\n').filter((line) => line.trim() && !/^(liatir: |Run )/.test(line));
}

/**
 * The background Liatir, and the Xvfb, session-bus and tool processes it starts: none may outlive the
 * commands it runs.
 */
function helperProcesses() {
  const helpers = [];
  for (const pid of fs.readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
    let cmdline;
    try {
      cmdline = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').join(' ');
    } catch {
      continue;
    }
    if (
      /Xvfb -displayfd 1 -screen 0 1280x1024x24/.test(cmdline)
      || /dbus-(daemon|launch) .*(--fork|--autolaunch)/.test(cmdline)
      || /^\S+ --command-host /.test(cmdline)
      || /\b_runner\.mjs\b/.test(cmdline)
    ) {
      helpers.push(`${pid} ${cmdline.trim()}`);
    }
  }
  return helpers;
}

/**
 * The pid of the background Liatir running now, once it has started its Xvfb. From an AppImage, a
 * second process shares its command line, the one serving its mount: the background Liatir is the
 * one Xvfb is the child of.
 */
async function backgroundLiatir() {
  for (let attempt = 0; attempt < 600; attempt += 1) {
    const pid = (helper) => helper.split(' ')[0];
    const hosts = helperProcesses().filter((helper) => / --command-host /.test(helper)).map(pid);
    const xvfb = helperProcesses().find((helper) => /Xvfb/.test(helper) && hosts.includes(parentOf(pid(helper))));
    if (xvfb) return Number(parentOf(pid(xvfb)));
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`no background Liatir with its Xvfb:\n${helperProcesses().join('\n')}`);
}

function parentOf(pid) {
  try {
    return fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ')[1];
  } catch {
    return null;
  }
}

/** Helpers that appeared since `before` and are still there after a moment to exit. */
async function leftovers(before) {
  // The background Liatir ends once its last command has; a run it stops may take a moment.
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const extra = helperProcesses().filter((helper) => !before.includes(helper));
    if (extra.length === 0) return [];
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return helperProcesses().filter((helper) => !before.includes(helper));
}

// ── Cases ───────────────────────────────────────────────────────────────────

const runId = /The Result is in Liatir's Results, run [0-9a-f-]{36}\./;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Every case: the command, the status the guide gives it, and what it must print. With `--json`,
 * `json` is what the one document standard output may hold must contain; see `mismatches`.
 */
const cases = [
  { name: '--help lists the commands', args: ['--help'], status: 0, stdout: [/liatir run <name>/, /liatir pipelines import <file>/, /liatir settings/, /liatir status/, /--parallel-runs <number>/, /--json/] },
  { name: 'status says that nothing runs', args: ['status'], status: 0, stdout: [/^No command is running\.\n$/] },
  { name: 'status --json lists no command', args: ['status', '--json'], status: 0, json: { status: 0, commands: [] } },
  { name: 'an unknown flag is a usage error', args: ['run', 'fastqc', '--bogus'], status: 2, stderr: [/does not accept `--bogus`/] },
  { name: 'a wrong command line is refused as JSON with --json', args: ['run', 'fastqc', '--bogus', '--json'], status: 2, stderr: [/does not accept `--bogus`/], json: { status: 2, error: /does not accept `--bogus`/ } },
  { name: 'with no workspace opened yet, it asks for one', args: ['list'], status: 2, stderr: [/No workspace has been opened in Liatir yet/] },
  { name: 'list creates the workspace it names', args: ['list', '--workspace', 'Demo'], status: 0, stdout: [/Created the workspace "Demo"\./, /Tools:\n {2}fastqc +FastQC/, /AI Models:/] },
  { name: 'list --json prints the same as JSON', args: ['list', '--json'], status: 0, json: { status: 0, workspace: 'Demo', runnables: [{ name: 'fastqc', label: 'FastQC', kind: 'tool' }], models: [{ name: /./, installed: false }] } },
  { name: 'help lists a tool\'s inputs', args: ['help', 'fastqc'], status: 0, stdout: [/FastQC \(Tool\)/, /input +FASTQ file \(FastQC\): file, required/] },
  { name: 'help --json lists them as JSON', args: ['help', 'fastqc', '--json'], status: 0, json: { status: 0, name: 'fastqc', label: 'FastQC', kind: 'tool', inputs: [{ name: 'input', type: 'file', required: true, step: 'FastQC' }] } },
  { name: 'an unknown name is a usage error', args: ['run', 'nope'], status: 2, stderr: [/Nothing is named "nope"\./] },
  { name: 'a usage error is JSON with --json', args: ['run', 'nope', '--json'], status: 2, stderr: [/Nothing is named "nope"\./], json: { status: 2, error: 'Nothing is named "nope". `liatir list` shows the names.' } },
  { name: 'an unknown input is a usage error', args: ['run', 'fastqc', '--input', 'reads=sample.fastq'], status: 2, stderr: [/There is no input named "reads"\. The inputs are: input\./] },
  { name: 'a missing input file is a usage error', args: ['run', 'fastqc', '--input', 'input=missing.fastq'], status: 2, stderr: [/File not found: .*\/missing\.fastq/] },
  { name: 'a failing run exits 1', args: ['run', 'fastqc', '--input', 'input=broken.fastq'], status: 1, stdout: [/FastQC: error/], stderr: [/the run ended error/] },
  { name: 'a failing run --json reports the run that failed', args: ['run', 'fastqc', '--input', 'input=broken.fastq', '--json'], status: 1, stderr: [/the run ended error/], json: { status: 1, error: /^the run ended error/, run: { id: uuid, status: 'error', steps: [{ name: 'FastQC', status: 'error' }] } } },
  { name: 'run makes a Result', args: ['run', 'fastqc', '--input', 'input=sample.fastq'], status: 0, stdout: [/Running FastQC in the workspace "Demo"\./, /FastQC: done/, runId] },
  { name: 'run --json reports the run', args: ['run', 'fastqc', '--input', 'input=sample.fastq', '--json'], status: 0, json: { status: 0, workspace: 'Demo', run: { id: uuid, name: 'FastQC', status: 'done', steps: [{ name: 'FastQC', status: 'done' }], outputs: [] } } },
  { name: 'a relative path is read from the current directory', args: ['run', 'fastqc', '--input', `input=${path.join('data', 'sample.fastq')}`], cwd: work, status: 0, stdout: [runId] },
  { name: 'pipelines import adds a pipeline', args: ['pipelines', 'import', 'qc.json'], status: 0, stdout: [/Imported the pipeline "Nightly QC" into the workspace "Demo"\./] },
  { name: 'pipelines import --json names it', args: ['pipelines', 'import', 'weekly.json', '--json'], status: 0, json: { status: 0, workspace: 'Demo', pipeline: { name: 'Weekly QC' } } },
  { name: 'help describes a pipeline, its name in any case', args: ['help', 'nightly qc'], status: 0, stdout: [/Nightly QC \(Pipeline\)/, /Run it with: liatir run "Nightly QC"/] },
  { name: 'run runs a saved pipeline', args: ['run', 'Nightly QC', '--input', 'input=sample.fastq'], status: 0, stdout: [/Running Nightly QC/, runId] },
  { name: 'a file that is not a pipeline is a usage error', args: ['pipelines', 'import', 'sample.fastq'], status: 2, stderr: [/is not a pipeline exported from Liatir/] },
  { name: 'plugins import adds a Plugin', args: ['plugins', 'import', plugin], status: 0, stdout: [/Imported the Plugin Pipeline Settlement Plugin\./] },
  { name: 'importing the same file again updates it', args: ['plugins', 'import', plugin], status: 0, stdout: [/Imported the Plugin/] },
  { name: 'plugins import --json names the Plugin', args: ['plugins', 'import', plugin, '--json'], status: 0, json: { status: 0, plugin: { name: 'Pipeline Settlement Plugin' } } },
  { name: 'list shows the Plugin once', args: ['list'], status: 0, stdout: [/Plugins:\n {2}"Pipeline Settlement Plugin" +Pipeline Settlement Plugin\n\n/] },
  { name: 'run runs a Plugin and prints its file', args: ['run', 'Pipeline Settlement Plugin', '--input', 'value=hello', '--input', 'delayMs=100'], status: 0, stdout: [/Settlement report: \/.*\.json/, runId] },
  { name: 'run --json lists the files it made', args: ['run', 'Pipeline Settlement Plugin', '--input', 'value=hello', '--input', 'delayMs=100', '--json'], status: 0, json: { status: 0, run: { status: 'done', outputs: [{ label: 'Settlement report', path: /^\/.*\.json$/ }] } } },
  { name: 'a missing required input is a usage error', args: ['run', 'Pipeline Settlement Plugin'], status: 2, stderr: [/Missing required pipeline input/] },
  { name: 'a missing Plugin file is a usage error', args: ['plugins', 'import', 'missing.lia'], status: 2, stderr: [/File not found: .*\/missing\.lia/] },
  { name: 'a file that is not a Plugin fails', args: ['plugins', 'import', 'fake.lia'], status: 1, stderr: [/Not a valid \.lia plugin/] },
  { name: 'an unknown AI Model is a usage error', args: ['models', 'install', 'no-such-model'], status: 2, stderr: [/Nothing is named "no-such-model"\./] },
  { name: 'settings runs one command at a time by default', args: ['settings'], status: 0, stdout: [/parallel-runs {2}1 {2}How many commands run at once\./] },
  { name: 'settings --parallel-runs changes it', args: ['settings', '--parallel-runs', '3'], status: 0, stdout: [/Set parallel-runs to 3\./, /parallel-runs {2}3 /] },
  { name: 'the setting is kept', args: ['settings', '--json'], status: 0, json: { status: 0, settings: { parallelRuns: 3 } } },
  { name: 'a parallel-runs out of range is a usage error', args: ['settings', '--parallel-runs', '0'], status: 2, stderr: [/`--parallel-runs` must be a whole number from 1 to 64, not `0`\./] },
  { name: 'settings --parallel-runs 1 goes back to one at a time', args: ['settings', '--parallel-runs', '1', '--json'], status: 0, json: { status: 0, settings: { parallelRuns: 1 } } },
];

/** The smallest AI Model with a Linux box: installed, then used, as a server would. */
const MODEL = 'openvax-mhcflurry-class1-presentation';
const modelCases = [
  { name: 'list shows the AI Model, not installed', args: ['list', '--workspace', 'Demo'], status: 0, stdout: [/ MHCflurry Class I Presentation$/m] },
  { name: 'models install downloads and installs it', args: ['models', 'install', MODEL], timeoutMs: 1_800_000, status: 0, stdout: [/Installing MHCflurry Class I Presentation\./, /\d+% of [\d.]+ GB/, /Installed MHCflurry Class I Presentation\./] },
  { name: 'list marks it installed', args: ['list'], status: 0, stdout: [/MHCflurry Class I Presentation \(installed\)/] },
  { name: 'installing it again does nothing', args: ['models', 'install', MODEL], status: 0, stdout: [/MHCflurry Class I Presentation is already installed\./] },
  { name: 'models install --json says so', args: ['models', 'install', MODEL, '--json'], status: 0, json: { status: 0, model: { name: MODEL, installed: true }, alreadyInstalled: true } },
  {
    name: 'run uses it through its AI Tool',
    args: ['run', 'ai-mhc-class-i-epitope-prediction', '--input', `modelId=${MODEL}`, '--input', 'inputFile=protein.fasta', '--input', 'alleles=HLA-A*02:01', '--input', 'topCount=5'],
    status: 0,
    stdout: [/MHC-I Epitope Prediction: done/, /Top peptide candidates: \/.*\.fasta/, runId],
  },
];

const results = [];

async function check(name, run) {
  const before = helperProcesses();
  const problems = [];
  try {
    await run(problems);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  for (const helper of await leftovers(before)) problems.push(`left running: ${helper}`);
  results.push({ name, problems });
  console.log(`  - ${name} ... ${problems.length ? 'FAILED' : 'ok'}`);
  for (const problem of problems) console.log(`      ${problem.split('\n').join('\n      ')}`);
}

/**
 * The documented status and output, and nothing stray on standard error unless another program the
 * command runs, such as the package manager, may write there. With `json`, standard output must be
 * one JSON document and nothing else.
 */
function expectOutput(problems, result, { status, stdout = [], stderr = [], json, allowStray = false }) {
  if (result.status !== status) problems.push(`status ${result.status ?? result.signal}, expected ${status}\n${result.stderr.trim()}`);
  for (const pattern of stdout) if (!pattern.test(result.stdout)) problems.push(`stdout does not match ${pattern}:\n${result.stdout.trim()}`);
  for (const pattern of stderr) if (!pattern.test(result.stderr)) problems.push(`stderr does not match ${pattern}:\n${result.stderr.trim()}`);
  if (json) {
    let document;
    try {
      document = JSON.parse(result.stdout);
    } catch {
      problems.push(`stdout is not one JSON document:\n${result.stdout.trim()}`);
    }
    if (document !== undefined) problems.push(...mismatches(document, json, 'document'));
  }
  const stray = allowStray ? [] : strayErrors(result.stderr);
  if (stray.length) problems.push(`stray lines on standard error:\n${stray.slice(0, 5).join('\n')}`);
}

/**
 * Where `actual` falls short of `expected`: an object needs every key `expected` names, a pattern
 * matches a string, an array needs a match for each element `expected` lists, anything else is
 * equal. So a case states what it is about and ignores the rest of the document.
 */
function mismatches(actual, expected, at) {
  const show = (value) => JSON.stringify(value, (_key, item) => (item instanceof RegExp ? String(item) : item));
  if (expected instanceof RegExp) {
    return typeof actual === 'string' && expected.test(actual) ? [] : [`${at} is ${show(actual)}, which does not match ${expected}`];
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) return [`${at} is ${show(actual)}, not a list`];
    if (expected.length === 0 && actual.length > 0) return [`${at} is ${show(actual)}, not empty`];
    return expected.flatMap((item) =>
      actual.some((candidate) => mismatches(candidate, item, at).length === 0) ? [] : [`${at} has nothing like ${show(item)}: ${show(actual)}`]);
  }
  if (expected !== null && typeof expected === 'object') {
    if (actual === null || typeof actual !== 'object') return [`${at} is ${show(actual)}, not an object`];
    return Object.entries(expected).flatMap(([key, value]) => mismatches(actual[key], value, `${at}.${key}`));
  }
  return actual === expected ? [] : [`${at} is ${show(actual)}, expected ${show(expected)}`];
}

console.log(`Command line, against ${BINARY}`);

if (MODE === '--xvfb-install') {
  await xvfbInstallChecks();
} else {
  for (const testCase of MODE === '--models' ? modelCases : cases) {
    await check(testCase.name, (problems) => expectOutput(problems, liatir(testCase.args, testCase), testCase));
  }
  await (MODE === '--models' ? modelChecks() : processChecks());
}

/** Two AI Tools at once, with commands allowed to run together: the AI Models still take turns. */
async function modelChecks() {
  const epitopes = modelCases.at(-1).args;
  await check('a second AI Model says that it waits for the first, then runs', async (problems) => {
    expectOutput(problems, liatir(['settings', '--parallel-runs', '2']), { status: 0 });
    const first = startLiatir(epitopes);
    await first.waitFor(/MHC-I Epitope Prediction: started/);
    const second = startLiatir(epitopes);
    expectOutput(problems, await first.ended, { status: 0, stdout: [runId] });
    expectOutput(problems, await second.ended, {
      status: 0,
      stdout: [/MHC-I Epitope Prediction: waiting for another AI Model to finish\n(.*\n)*.*MHC-I Epitope Prediction: done/, runId],
    });
  });
}

/**
 * What only processes can show: the open app, a missing Xvfb, a desktop service that fails, a
 * killed Liatir, several commands at once, and many runs in a row.
 */
async function processChecks() {
  await check('with the app open, a command stops with status 3', async (problems) => {
    const lock = path.join(home, '.local', 'share', 'app.liatir.app', 'liatir.lock');
    // `flock` holds the lock exactly as the app does. `--close` leaves it to `flock` alone, so
    // killing its process group releases it. It waits for the lock: the background Liatir of the
    // case before is gone from the process list a few milliseconds before it releases it.
    const holder = spawn('flock', ['--timeout', '10', '--close', lock, 'sleep', '120'], { stdio: 'ignore', detached: true });
    const released = once(holder, 'exit');
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (holder.exitCode !== null) throw new Error(`flock could not take the lock: status ${holder.exitCode}`);
      expectOutput(problems, liatir(['list']), { status: 3, stderr: [/Liatir is already open on this computer/] });
      expectOutput(problems, liatir(['list', '--json']), {
        status: 3,
        stderr: [/Liatir is already open on this computer/],
        json: { status: 3, error: /^Liatir is already open on this computer/ },
      });
    } finally {
      if (holder.exitCode === null) process.kill(-holder.pid, 'SIGKILL');
      await released;
    }
  });

  await check('without Xvfb and without a terminal, it says how to install it', async (problems) => {
    // A PATH with every system program but Xvfb.
    const bin = path.join(work, 'bin-without-xvfb');
    fs.mkdirSync(bin);
    for (const dir of ['/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].filter((d) => fs.existsSync(d))) {
      for (const name of fs.readdirSync(dir)) {
        if (name !== 'Xvfb' && !fs.existsSync(path.join(bin, name))) fs.symlinkSync(path.join(dir, name), path.join(bin, name));
      }
    }
    expectOutput(problems, liatir(['list'], { env: { ...cronEnvironment, PATH: bin } }), {
      status: 3,
      stderr: [/Xvfb is not installed/, /Run the command again with --install-xvfb/],
    });
  });

  await check('a desktop service that does not start holds no command up', async (problems) => {
    // A session bus whose portal, the service GTK asks for as it starts, never comes up.
    const services = path.join(work, 'bus-services');
    fs.mkdirSync(services);
    fs.writeFileSync(path.join(services, 'portal.service'),
      '[D-BUS Service]\nName=org.freedesktop.portal.Desktop\nExec=/bin/sleep 60\n');
    const config = path.join(work, 'bus.conf');
    fs.writeFileSync(config, `<busconfig>
      <listen>unix:tmpdir=${work}</listen>
      <servicedir>${services}</servicedir>
      <policy context="default"><allow send_destination="*"/><allow receive_sender="*"/><allow own="*"/></policy>
    </busconfig>`);
    const bus = spawn('dbus-daemon', ['--nofork', '--print-address', `--config-file=${config}`], { stdio: ['ignore', 'pipe', 'ignore'] });
    try {
      const [address] = await once(bus.stdout, 'data');
      const env = { ...cronEnvironment, DBUS_SESSION_BUS_ADDRESS: String(address).trim() };
      // GTK waits 25 seconds for the portal.
      expectOutput(problems, liatir(['list'], { env, timeoutMs: 20_000 }), { status: 0 });
    } finally {
      bus.kill();
    }
  });

  await check('two runs of a Plugin keep a file each, though it gives both the same name', async (problems) => {
    const outputs = ['first', 'second'].map((value) => {
      const run = liatir(['run', 'Pipeline Settlement Plugin', '--input', `value=${value}`, '--input', 'delayMs=0', '--json']);
      expectOutput(problems, run, { status: 0 });
      return JSON.parse(run.stdout).run.outputs[0].path;
    });
    const values = outputs.map((file) => JSON.parse(fs.readFileSync(file, 'utf8')).value);
    if (values.join() !== 'first,second') problems.push(`the files hold ${values.join(' and ')}: ${outputs.join(', ')}`);
  });

  // The run waits long enough to be stopped halfway; the check then sees it gone in seconds.
  const longRun = ['run', 'Pipeline Settlement Plugin', '--input', 'value=x', '--input', 'delayMs=60000'];
  const fastqc = ['run', 'fastqc', '--input', 'input=sample.fastq'];

  await check('a killed command stops its run, and the background Liatir and Xvfb end', async () => {
    const command = startLiatir(longRun);
    await command.waitFor(/Running Pipeline Settlement Plugin/);
    await backgroundLiatir();
    command.child.kill('SIGKILL');
    await command.ended;
  });

  await check('a killed background Liatir ends its commands with status 1, and Xvfb and the tool with it', async (problems) => {
    const command = startLiatir(longRun);
    await command.waitFor(/Pipeline Settlement Plugin: started/);
    // Otherwise the check that the tool is gone would pass with no tool ever there.
    for (let attempt = 0; !helperProcesses().some((helper) => /_runner\.mjs/.test(helper)); attempt += 1) {
      if (attempt === 100) throw new Error('the tool did not start');
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    process.kill(await backgroundLiatir(), 'SIGKILL');
    expectOutput(problems, await command.ended, { status: 1, stdout: [/Running/], stderr: [/Liatir stopped before the command finished\./] });
  });

  await check('a second command waits for its turn, then runs', async (problems) => {
    const first = startLiatir(longRun.with(-1, 'delayMs=3000'));
    await first.waitFor(/Running Pipeline Settlement Plugin/);
    const second = startLiatir(fastqc);
    await second.waitFor(/Waiting for its turn: 1 command ahead of it\./);
    // With --json, the wait is not printed: standard output holds the document alone.
    const third = startLiatir([...fastqc, '--json']);
    expectOutput(problems, await first.ended, { status: 0, stdout: [runId] });
    expectOutput(problems, await second.ended, { status: 0, stdout: [/Waiting for its turn/, /Running FastQC/, runId] });
    expectOutput(problems, await third.ended, { status: 0, json: { status: 0, run: { id: uuid, status: 'done' } } });
  });

  await check('status shows what runs and what waits, from any environment', async (problems) => {
    const elsewhere = { ...cronEnvironment, CONDA_PREFIX: '/opt/other' };
    const first = startLiatir(longRun.with(-1, 'delayMs=8000'));
    await first.waitFor(/Pipeline Settlement Plugin: started/);
    const second = startLiatir(fastqc);
    await second.waitFor(/Waiting for its turn/);
    // It answers while they run, although a run typed there would wait for them.
    expectOutput(problems, liatir(['status'], { env: elsewhere }), {
      status: 0,
      stdout: [/^Running in the workspace "Demo":\n {2}run "Pipeline Settlement Plugin" {2}started \d+ s ago, at Pipeline Settlement Plugin\nWaiting:\n {2}run fastqc +arrived \d+ s ago, waits for its turn\n$/],
    });
    const third = startLiatir(fastqc, { env: elsewhere });
    await third.waitFor(/Waiting for the commands Liatir is running from another environment/);
    expectOutput(problems, liatir(['status', '--json']), {
      status: 0,
      json: {
        status: 0,
        workspace: 'Demo',
        commands: [
          { command: 'run "Pipeline Settlement Plugin"', state: 'running', since: /^\d{4}-\d\d-\d\dT/, step: 'Pipeline Settlement Plugin' },
          { command: 'run fastqc', state: 'waiting', waitingFor: 'turn' },
          { command: 'run fastqc', state: 'waiting', waitingFor: 'environment' },
        ],
      },
    });
    for (const command of [first, second, third]) expectOutput(problems, await command.ended, { status: 0, stdout: [runId] });
  });

  await check('Ctrl+C stops only its own command, and the next one runs', async (problems) => {
    const first = startLiatir(longRun);
    await first.waitFor(/Running Pipeline Settlement Plugin/);
    const second = startLiatir(fastqc);
    await second.waitFor(/Waiting for its turn/);
    const interrupted = Date.now();
    first.child.kill('SIGINT');
    const stopped = await first.ended;
    if (stopped.signal !== 'SIGINT') problems.push(`the interrupted command ended with ${stopped.status ?? stopped.signal}`);
    expectOutput(problems, await second.ended, { status: 0, stdout: [runId] });
    // Had the interrupted run gone on, the next one would have waited its full minute.
    if (Date.now() - interrupted > 30_000) problems.push(`the next command waited ${Date.now() - interrupted} ms`);
  });

  await check('with parallel-runs 3, three runs go at once', async (problems) => {
    expectOutput(problems, liatir(['settings', '--parallel-runs', '3']), { status: 0 });
    try {
      const commands = [0, 1, 2].map(() => startLiatir(longRun.with(-1, 'delayMs=5000')));
      const ended = await Promise.all(commands.map((command) => command.ended));
      for (const result of ended) expectOutput(problems, result, { status: 0, stdout: [runId] });
      if (ended.some((result) => /Waiting/.test(result.stdout))) problems.push('a run waited for its turn');
      const ids = new Set(ended.map((result) => result.stdout.match(runId)?.[0]));
      if (ids.size !== 3) problems.push(`the runs share an id: ${[...ids].join(', ')}`);
      // Run one after another, their reports would be written at least 5 s apart.
      const written = ended.map((result) => fs.statSync(result.stdout.match(/Settlement report: (\/\S+\.json)/)[1]).mtimeMs);
      if (Math.max(...written) - Math.min(...written) > 3000) problems.push('the runs did not overlap');
    } finally {
      expectOutput(problems, liatir(['settings', '--parallel-runs', '1']), { status: 0 });
    }
  });

  await check('a command from another environment waits for those running', async (problems) => {
    const first = startLiatir(longRun.with(-1, 'delayMs=3000'));
    await first.waitFor(/Running Pipeline Settlement Plugin/);
    // Another conda environment, for example: a variable that is not only the terminal's.
    const second = startLiatir(fastqc, { env: { ...cronEnvironment, CONDA_PREFIX: '/opt/other' } });
    expectOutput(problems, await first.ended, { status: 0 });
    expectOutput(problems, await second.ended, {
      status: 0,
      stdout: [/Waiting for the commands Liatir is running from another environment/, runId],
    });
  });

  await check('a command for another workspace waits for those running', async (problems) => {
    const first = startLiatir(longRun.with(-1, 'delayMs=3000'));
    await first.waitFor(/Running Pipeline Settlement Plugin in the workspace "Demo"/);
    const second = startLiatir(['list', '--workspace', 'Other']);
    expectOutput(problems, await first.ended, { status: 0 });
    expectOutput(problems, await second.ended, {
      status: 0,
      stdout: [/Waiting for the commands in the workspace "Demo" to finish\.\n(.*\n)*Created the workspace "Other"\./],
    });
    expectOutput(problems, liatir(['list', '--workspace', 'Demo']), { status: 0 });
  });

  await check('twenty runs in a row: none fails, none is noisy', async (problems) => {
    for (let run = 1; run <= 20; run += 1) {
      const env = run % 2 ? cronEnvironment : { ...withoutDisplay(process.env), HOME: home };
      const result = liatir(['run', 'fastqc', '--input', 'input=sample.fastq'], { env });
      const before = problems.length;
      expectOutput(problems, result, { status: 0, stdout: [runId] });
      if (problems.length > before) {
        problems.splice(before, 0, `run ${run}${run % 2 ? '' : ' (with the caller\'s environment)'}:`);
        break;
      }
    }
  });
}

/** Removes the system's Xvfb, then lets Liatir install it: refused at its question, accepted, and with the flag. */
async function xvfbInstallChecks() {
  const xvfbInstalled = () => fs.existsSync('/usr/bin/Xvfb');
  const removeXvfb = () => {
    const result = spawnSync('sudo', ['-n', 'apt-get', 'remove', '-y', 'xvfb'], { encoding: 'utf8' });
    if (result.status !== 0 || xvfbInstalled()) throw new Error(`Could not remove Xvfb:\n${result.stderr}`);
  };
  /** As a person runs it: on a terminal, which `script` provides, typing `answer` at the question. */
  const atTerminal = (args, answer) => {
    const quote = (word) => `'${word.replaceAll("'", "'\\''")}'`;
    const result = spawnSync('script', ['--quiet', '--return', '--command', [BINARY, ...args].map(quote).join(' '), '/dev/null'], {
      cwd: data, env: cronEnvironment, input: `${answer}\n`, encoding: 'utf8', timeout: 600_000,
    });
    return { status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr };
  };

  await check('answering "n" at the question installs nothing and says how to', (problems) => {
    removeXvfb();
    expectOutput(problems, atTerminal(['list', '--workspace', 'Demo'], 'n'), {
      status: 3,
      stdout: [/Install Xvfb\? \[Y\/n\]/, /Xvfb is needed to run Liatir without a display\. Install it with `sudo apt-get install -y xvfb`\./],
    });
    if (xvfbInstalled()) problems.push('Xvfb was installed after the answer "n"');
  });

  await check('pressing Enter at the question installs Xvfb, and the command goes on', (problems) => {
    expectOutput(problems, atTerminal(['list', '--workspace', 'Demo'], ''), {
      status: 0,
      stdout: [/Install Xvfb\? \[Y\/n\]/, /Created the workspace "Demo"\./],
    });
    if (!xvfbInstalled()) problems.push('Xvfb is not installed');
  });

  await check('--install-xvfb installs it without asking, as cron runs it', (problems) => {
    removeXvfb();
    expectOutput(problems, liatir(['list', '--install-xvfb'], { timeoutMs: 600_000 }), {
      status: 0,
      stdout: [/Workspace: Demo/],
      allowStray: true,
    });
    if (!xvfbInstalled()) problems.push('Xvfb is not installed');
  });
}

function withoutDisplay(env) {
  const { DISPLAY: _display, WAYLAND_DISPLAY: _wayland, ...rest } = env;
  return rest;
}

fs.rmSync(work, { recursive: true, force: true });
const failed = results.filter((result) => result.problems.length);
console.log(`\nCommand line: ${results.length - failed.length} passed, ${failed.length} failed.`);
process.exit(failed.length ? 1 : 0);
