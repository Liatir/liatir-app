import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const rootDir = resolve(import.meta.dirname, '../..');
let repo: string | undefined;

function git(cwd: string, ...args: string[]) {
  const result = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], {
    cwd,
    encoding: 'utf8',
  });
  expect(result.status, result.stderr).toBe(0);
  return result.stdout;
}

function write(file: string, content: string) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function writePackage(dir: string, name: string, extra: Record<string, unknown> = {}) {
  write(join(dir, 'package.json'), `${JSON.stringify({ name, version: '1.0.0', files: ['dist'], ...extra }, null, 2)}\n`);
  write(join(dir, 'package-lock.json'), `${JSON.stringify({
    name,
    version: '1.0.0',
    lockfileVersion: 3,
    requires: true,
    packages: { '': { name, version: '1.0.0' } },
  }, null, 2)}\n`);
}

/**
 * A committed repository shaped like this one, with packages that do not exist on npm. Its browser
 * bridge build records which shared source files it was given.
 */
function createRepo(): string {
  repo = mkdtempSync(join(tmpdir(), 'liatir-publish-'));
  for (const file of ['scripts/publish-liatir-packages.mjs', 'scripts/node-cli.mjs', '.gitattributes']) {
    write(join(repo, file), readFileSync(resolve(rootDir, file), 'utf8'));
  }
  write(join(repo, '.gitignore'), 'node_modules/\ndist/\n');
  write(join(repo, 'package.json'), `${JSON.stringify({
    name: 'fixture',
    private: true,
    scripts: { 'browser-api:build': 'node scripts/fake-browser-api.mjs' },
  }, null, 2)}\n`);
  write(join(repo, 'scripts/fake-browser-api.mjs'), [
    "import { readdirSync, writeFileSync } from 'node:fs';",
    "writeFileSync(process.env.FIXTURE_SEEN, readdirSync('packages/liatir-core/src').join('\\n'));",
    "if (process.env.FIXTURE_STALE) writeFileSync('packages/liatir-api/src/browser-api.js', 'export const regenerated = true;\\n');",
    '',
  ].join('\n'));
  write(join(repo, 'packages/liatir-core/src/index.ts'), 'export const shared = true;\n');
  write(join(repo, 'packages/liatir-api/src/browser-api.js'), 'export const regenerated = false;\n');
  writePackage(join(repo, 'packages/liatir-api'), 'liatir-publish-fixture-api');
  writePackage(join(repo, 'packages/liatir-cli'), 'liatir-publish-fixture-cli', {
    bin: { 'fixture-lia': 'dist/cli.js' },
    scripts: { build: 'node build.mjs' },
  });
  write(join(repo, 'packages/liatir-cli/build.mjs'), [
    "import { mkdirSync, writeFileSync } from 'node:fs';",
    "mkdirSync('dist', { recursive: true });",
    "writeFileSync('dist/cli.js', '#!/usr/bin/env node\\n');",
    '',
  ].join('\n'));
  write(join(repo, 'packages/liatir-cli/src/commands/init.ts'), [
    'const dependencies = {',
    '  "@liatir/cli": "^1.0.0",',
    '  "@liatir/api": "^1.0.0",',
    '};',
    '',
  ].join('\n'));
  git(repo, 'init', '-q');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'fixture');
  return repo;
}

/** A dry run, which never contacts the registry. */
function dryRun(cwd: string, env: Record<string, string> = {}) {
  return spawnSync(process.execPath, ['scripts/publish-liatir-packages.mjs', '--dry-run', '--version', '1.0.1'], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      FIXTURE_SEEN: join(cwd, 'seen.txt'),
      LIATIR_NPM_CACHE: join(cwd, 'npm-cache'),
      ...env,
    },
  });
}

function expectCheckoutRemoved(cwd: string) {
  expect(existsSync(join(cwd, '.liatir-publish'))).toBe(false);
  expect(git(cwd, 'worktree', 'list', '--porcelain').match(/^worktree /gm)).toHaveLength(1);
}

afterEach(() => {
  if (repo) rmSync(repo, { recursive: true, force: true });
  repo = undefined;
});

// Each run installs, builds and packs real npm packages.
describe('npm publishing', { timeout: 120_000 }, () => {
  it('checks package sources out with LF on every system', () => {
    const attributes = git(rootDir, 'check-attr', 'eol', '--', 'packages/liatir-cli/src/cli.ts', 'packages/liatir-core/src/index.ts');
    expect(attributes.trim().split('\n')).toEqual([
      'packages/liatir-cli/src/cli.ts: eol: lf',
      'packages/liatir-core/src/index.ts: eol: lf',
    ]);
  });

  it('builds the last commit and leaves unsaved work out of the release and in place', () => {
    const cwd = createRepo();
    const unfinished = join(cwd, 'packages/liatir-core/src/unfinished.ts');
    writeFileSync(unfinished, 'export const draft = true;\n');
    const initCommand = readFileSync(join(cwd, 'packages/liatir-cli/src/commands/init.ts'), 'utf8');

    const run = dryRun(cwd);
    expect(run.status, `${run.stdout}\n${run.stderr}`).toBe(0);

    expect(run.stdout).toContain('Prepared @liatir packages at version 1.0.1.');
    expect(readFileSync(join(cwd, 'seen.txt'), 'utf8')).toBe('index.ts');
    expect(existsSync(unfinished)).toBe(true);
    expect(JSON.parse(readFileSync(join(cwd, 'packages/liatir-api/package.json'), 'utf8')).version).toBe('1.0.0');
    expect(readFileSync(join(cwd, 'packages/liatir-cli/src/commands/init.ts'), 'utf8')).toBe(initCommand);
    expectCheckoutRemoved(cwd);
  });

  it('refuses a committed browser bridge that is out of date, before publishing anything', () => {
    const cwd = createRepo();

    const run = dryRun(cwd, { FIXTURE_STALE: '1' });
    expect(run.status).toBe(1);

    expect(run.stderr).toContain('Refusing to publish: regenerating the browser bridge changed committed files.');
    expect(run.stderr).toContain('packages/liatir-api/src/browser-api.js');
    expect(run.stdout).not.toContain('Publishing liatir-publish-fixture-api');
    expectCheckoutRemoved(cwd);
  });
});
