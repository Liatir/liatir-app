import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { update } from '../../packages/liatir-cli/src/commands/update';

let projectRoot: string | undefined;

/** A Node Plugin project as @liatir/cli 1.x scaffolded it, plus a script that runs the app. */
function createLegacyProject(): string {
  projectRoot = mkdtempSync(join(tmpdir(), 'liatir-update-'));
  const pkg = {
    name: 'demo-plugin',
    scripts: {
      dev: 'liatir dev',
      build: 'tsc --noEmit && liatir build',
      update: 'liatir update',
      app: 'liatir run "Align samples"',
    },
    devDependencies: { '@liatir/cli': '^1.10.0', '@liatir/api': '^1.10.0' },
  };
  writeFileSync(join(projectRoot, 'package.json'), JSON.stringify(pkg, null, 2));
  return projectRoot;
}

/** Runs `update` from `cwd` without touching the network, capturing what it prints. */
async function runUpdate(cwd: string, args: string[]): Promise<string[]> {
  const lines: string[] = [];
  const logSpy = vi.spyOn(console, 'log').mockImplementation((message?: unknown) => {
    lines.push(String(message ?? ''));
  });
  const previousCwd = process.cwd();
  try {
    process.chdir(cwd);
    await update(args);
  } finally {
    process.chdir(previousCwd);
    logSpy.mockRestore();
  }
  return lines;
}

function readScripts(root: string): Record<string, string> {
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
}

afterEach(() => {
  if (projectRoot) rmSync(projectRoot, { recursive: true, force: true });
  projectRoot = undefined;
});

describe('lia update', () => {
  it('renames the 1.x Plugin commands to lia and leaves the desktop app command alone', async () => {
    const root = createLegacyProject();
    const lines = await runUpdate(root, ['--no-install', '--version', '2.0.0']);

    expect(readScripts(root)).toEqual({
      dev: 'lia dev',
      build: 'tsc --noEmit && lia build',
      update: 'lia update',
      app: 'liatir run "Align samples"',
    });
    expect(lines).toContain('Renamed `liatir` to `lia` in package.json scripts: dev, build, update.');
  });

  it('only reports the rename on a dry run', async () => {
    const root = createLegacyProject();
    const lines = await runUpdate(root, ['--dry-run', '--no-install', '--version', '2.0.0']);

    expect(readScripts(root).dev).toBe('liatir dev');
    expect(lines).toContain('Would rename `liatir` to `lia` in package.json scripts: dev, build, update.');
  });
});
