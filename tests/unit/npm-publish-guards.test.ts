import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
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

/** A committed repository holding the publish script and one package source file. */
function createRepo(): string {
  repo = mkdtempSync(join(tmpdir(), 'liatir-publish-guards-'));
  mkdirSync(join(repo, 'scripts'));
  mkdirSync(join(repo, 'packages', 'demo'), { recursive: true });
  for (const file of ['scripts/publish-liatir-packages.mjs', 'scripts/node-cli.mjs', '.gitattributes']) {
    copyFileSync(resolve(rootDir, file), join(repo, file));
  }
  writeFileSync(join(repo, 'packages/demo/cli.js'), '#!/usr/bin/env node\nconsole.log("demo");\n');
  git(repo, 'init', '-q');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'fixture');
  return repo;
}

/** A dry run: a guard that fails to stop it would only reach the build step, never npm. */
function dryRun(cwd: string) {
  return spawnSync(process.execPath, ['scripts/publish-liatir-packages.mjs', '--dry-run'], { cwd, encoding: 'utf8' });
}

afterEach(() => {
  if (repo) rmSync(repo, { recursive: true, force: true });
  repo = undefined;
});

describe('npm publish guards', () => {
  it('checks package sources out with LF on every system', () => {
    const attributes = git(rootDir, 'check-attr', 'eol', '--', 'packages/liatir-cli/src/cli.ts', 'packages/liatir-core/src/index.ts');
    expect(attributes.trim().split('\n')).toEqual([
      'packages/liatir-cli/src/cli.ts: eol: lf',
      'packages/liatir-core/src/index.ts: eol: lf',
    ]);
  });

  it('refuses an uncommitted file before building anything', () => {
    const cwd = createRepo();
    writeFileSync(join(cwd, 'packages/demo/unfinished.ts'), 'export const draft = true;\n');

    const run = dryRun(cwd);
    expect(run.status).toBe(1);

    expect(run.stderr).toContain('Refusing to publish: before building, these files differ from the last commit.');
    expect(run.stderr).toContain('packages/demo/unfinished.ts');
    expect(run.stdout).not.toContain('browser-api:build');
  });

  it('writes a CRLF package file again with LF, which Git does not see as a change', () => {
    const cwd = createRepo();
    const launcher = join(cwd, 'packages/demo/cli.js');
    writeFileSync(launcher, '#!/usr/bin/env node\r\nconsole.log("demo");\r\n');

    const run = dryRun(cwd);

    expect(run.stdout).toContain('Rewrote 1 package file with LF line endings.');
    expect(readFileSync(launcher, 'utf8')).toBe('#!/usr/bin/env node\nconsole.log("demo");\n');
  });
});
