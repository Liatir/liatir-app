import { describe, expect, it } from 'vitest';
import type { LiatirHeadlessCommand } from '@liatir/core';
import { describeCommand, statusText } from '$lib/headless/status';

const typed = { cwd: '/home/me', json: false };

describe('liatir status', () => {
  it('names a command by its words and what it acts on, without its inputs', () => {
    const commands: [LiatirHeadlessCommand, string][] = [
      [{ ...typed, command: 'run', name: 'fastqc', inputs: [{ name: 'reads', value: 'patient-7.fastq' }] }, 'run fastqc'],
      [{ ...typed, command: 'run', name: 'Align samples', inputs: [] }, 'run "Align samples"'],
      [{ ...typed, command: 'models-install', name: 'uce' }, 'models install uce'],
      [{ ...typed, command: 'pipelines-import', file: './a/b.json' }, 'pipelines import ./a/b.json'],
      [{ ...typed, command: 'list' }, 'list'],
    ];
    for (const [command, description] of commands) expect(describeCommand(command)).toBe(description);
  });

  it('says plainly that nothing runs', () => {
    expect(statusText({ status: 0, commands: [] }, 0)).toBe('No command is running.');
  });

  it('lists what runs, then what waits and why', () => {
    const now = Date.parse('2026-12-07T12:00:00Z');
    expect(statusText({
      status: 0,
      workspace: 'Demo',
      commands: [
        { command: 'run fastqc', state: 'running', since: '2026-12-07T11:59:48Z', step: 'FastQC' },
        { command: 'run "Fold it"', state: 'running', since: '2026-12-07T10:55:00Z', step: 'Structure', waitingFor: 'ai-model' },
        { command: 'run minimap2', state: 'waiting', since: '2026-12-07T11:57:30Z', waitingFor: 'turn' },
      ],
    }, now)).toBe([
      'Running in the workspace "Demo":',
      '  run fastqc     started 12 s ago, at FastQC',
      '  run "Fold it"  started 1 h 5 min ago, at Structure, waits for another AI Model to finish',
      'Waiting:',
      '  run minimap2   arrived 2 min ago, waits for its turn',
    ].join('\n'));
  });
});
