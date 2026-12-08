import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
}));

vi.mock('$lib/api', () => ({
  liatir: () => ({ invoke: mocks.invoke }),
}));

vi.mock('$lib/stores/workspace.svelte', () => ({
  workspaceStore: { activeId: 'pipeline-settlement-workspace' },
}));

import { RunCancelledError } from '../../frontend/src/lib/pipeline/cancellation';
import { runAIPython } from '../../frontend/src/lib/ai/runtime';

const MODEL = {
  id: 'settlement-model',
  name: 'Settlement Model',
  install: {
    runtimeId: 'settlement-runtime',
    modelCacheSubdir: 'model-cache/settlement',
  },
} as never;

describe('AI Tool pipeline settlement', () => {
  beforeEach(() => {
    mocks.invoke.mockReset();
  });

  it('waits for the terminal AI Job and its final output instead of resolving after spawn', async () => {
    let statusReads = 0;
    let outputReads = 0;
    mocks.invoke.mockImplementation(async (command: string) => {
      if (command === 'lia_ai_python_spawn') return { jobId: 'ai-job-1' };
      if (command === 'lia_jobs_status') {
        statusReads += 1;
        return statusReads === 1
          ? { status: { type: 'running' } }
          : { status: { type: 'done', exitCode: 0 }, metadata: {} };
      }
      if (command === 'lia_jobs_get_output') {
        outputReads += 1;
        const stdout = outputReads < 3 ? ['started'] : ['started', '{"settled":true}'];
        return { stdout, stderr: [], stdoutTotal: stdout.length, stderrTotal: 0 };
      }
      throw new Error(`Unexpected command: ${command}`);
    });

    const result = await runAIPython(MODEL, 'print("ok")', {}, {
      timeoutSeconds: 10,
    });

    expect(statusReads).toBe(2);
    expect(outputReads).toBe(3);
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe('started\n{"settled":true}');
  });

  it('kills the spawned AI Job when its owning pipeline is cancelled', async () => {
    const controller = new AbortController();
    mocks.invoke.mockImplementation(async (command: string) => {
      if (command === 'lia_ai_python_spawn') return { jobId: 'ai-job-cancel' };
      if (command === 'lia_jobs_status') {
        controller.abort();
        return { status: { type: 'running' } };
      }
      if (command === 'lia_jobs_get_output') {
        return { stdout: [], stderr: [], stdoutTotal: 0, stderrTotal: 0 };
      }
      if (command === 'lia_jobs_kill') return true;
      throw new Error(`Unexpected command: ${command}`);
    });

    await expect(runAIPython(MODEL, 'print("never")', {}, {
      signal: controller.signal,
      timeoutSeconds: 10,
    })).rejects.toBeInstanceOf(RunCancelledError);
    expect(mocks.invoke).toHaveBeenCalledWith('lia_jobs_kill', { jobId: 'ai-job-cancel' });
  });

  describe('when another AI Model is running', () => {
    /** Jobs that run until the test ends them, as the Rust registry keeps them. */
    function jobs() {
      const states = new Map<string, string>();
      const started: string[] = [];
      mocks.invoke.mockImplementation(async (command: string, payload: Record<string, unknown>) => {
        const id = payload.jobId as string;
        switch (command) {
          case 'lia_ai_python_spawn':
          case 'lia_jobs_begin_logical': {
            const jobId = `${command === 'lia_ai_python_spawn' ? 'run' : 'wait'} ${payload.label}`;
            states.set(jobId, 'running');
            started.push(jobId);
            return { jobId };
          }
          case 'lia_jobs_status': return { status: { type: states.get(id) }, metadata: {} };
          case 'lia_jobs_get_output': return { stdout: [], stderr: [], stdoutTotal: 0, stderrTotal: 0 };
          case 'lia_jobs_finish_logical':
          case 'lia_jobs_kill':
            if (states.get(id) === 'running') states.set(id, command === 'lia_jobs_kill' ? 'killed' : 'done');
            return true;
          default: throw new Error(`Unexpected command: ${command}`);
        }
      });
      return { states, started };
    }
    const FIRST = 'run First';
    const WAIT = 'wait Second (waiting for another AI Model)';

    it('waits for it, listed in Jobs, and says so in its log', async () => {
      const { states, started } = jobs();
      const log: string[] = [];
      const jobIds: string[] = [];
      const first = runAIPython(MODEL, '', {}, { jobLabel: 'First' });
      const second = runAIPython(MODEL, '', {}, {
        jobLabel: 'Second', onLog: (line) => log.push(line), onJobId: (id) => jobIds.push(id),
      });
      await vi.waitFor(() => expect(started).toEqual([FIRST, WAIT]));
      expect(log).toEqual(['Waiting for another AI Model to finish.']);

      states.set(FIRST, 'done');
      expect((await first).ok).toBe(true);
      await vi.waitFor(() => expect(started).toEqual([FIRST, WAIT, 'run Second']), { timeout: 3000 });
      expect(states.get(WAIT)).toBe('done');
      expect(jobIds).toEqual([WAIT, 'run Second']);
      states.set('run Second', 'done');
      expect((await second).ok).toBe(true);
    });

    it('never starts when it is stopped from Jobs while it waits, and lets the next one go', async () => {
      const { states, started } = jobs();
      const first = runAIPython(MODEL, '', {}, { jobLabel: 'First' });
      const second = runAIPython(MODEL, '', {}, { jobLabel: 'Second' });
      const third = runAIPython(MODEL, '', {}, { jobLabel: 'Third' });
      await vi.waitFor(() => expect(started).toHaveLength(3));
      states.set(WAIT, 'killed');
      await expect(second).rejects.toBeInstanceOf(RunCancelledError);

      states.set(FIRST, 'done');
      await first;
      await vi.waitFor(() => expect(started).toContain('run Third'), { timeout: 3000 });
      states.set('run Third', 'done');
      await third;
      expect(started).not.toContain('run Second');
    });

    it('never starts when its owning run is cancelled while it waits', async () => {
      const { states, started } = jobs();
      const cancelled = new AbortController();
      const first = runAIPython(MODEL, '', {}, { jobLabel: 'First' });
      const second = runAIPython(MODEL, '', {}, { jobLabel: 'Second', signal: cancelled.signal });
      await vi.waitFor(() => expect(started).toEqual([FIRST, WAIT]));
      cancelled.abort();
      await expect(second).rejects.toBeInstanceOf(RunCancelledError);
      expect(states.get(WAIT)).toBe('killed');
      states.set(FIRST, 'done');
      await first;
      expect(started).toEqual([FIRST, WAIT]);
    });
  });
});
