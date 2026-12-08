import { describe, expect, it } from 'vitest';
import { decide, workspaceKey, type QueuedCommand } from '$lib/headless/queue';

const run = (id: number, workspace: string | null = null): QueuedCommand => ({ id, takesPlace: true, workspace });
const list = (id: number, workspace: string | null = null): QueuedCommand => ({ id, takesPlace: false, workspace });
const RUNNING = { takesPlace: true };

describe('the queue of the background Liatir', () => {
  it('runs one command at a time by default, in arrival order', () => {
    const decision = decide([run(1), run(2), run(3)], [], 'demo', 1);
    expect(decision.start).toEqual([1]);
    expect(decision.waits.get(2)).toEqual({ reason: 'turn', ahead: 1 });
    expect(decision.waits.get(3)).toEqual({ reason: 'turn', ahead: 2 });
  });

  it('runs as many at once as the setting allows, counting those running', () => {
    expect(decide([run(1), run(2), run(3)], [], 'demo', 2).start).toEqual([1, 2]);
    const decision = decide([run(4), run(5)], [RUNNING, RUNNING], 'demo', 3);
    expect(decision.start).toEqual([4]);
    expect(decision.waits.get(5)).toEqual({ reason: 'turn', ahead: 3 });
  });

  it('never makes list, help or settings wait for a place', () => {
    const decision = decide([run(1), list(2)], [RUNNING], 'demo', 1);
    expect(decision.start).toEqual([2]);
    expect(decision.waits.get(1)).toEqual({ reason: 'turn', ahead: 1 });
  });

  it('opens another workspace only when nothing runs, and only before anything else starts', () => {
    expect(decide([run(1, 'other')], [RUNNING], 'demo', 4).waits.get(1)).toEqual({ reason: 'workspace' });
    expect(decide([list(1, 'other')], [{ takesPlace: false }], 'demo', 4).start).toEqual([]);

    const decision = decide([run(1, 'other'), run(2), run(3, 'demo')], [], 'demo', 4);
    // The second names no workspace, so it uses the one the first opens.
    expect(decision.start).toEqual([1, 2]);
    expect(decision.open).toBe('other');
    expect(decision.waits.get(3)).toEqual({ reason: 'workspace' });
  });

  it('lets no run overtake one that waits for its workspace', () => {
    const decision = decide([run(1, 'other'), run(2), list(3)], [RUNNING], 'demo', 4);
    expect(decision.start).toEqual([3]);
    expect(decision.waits.get(2)).toEqual({ reason: 'turn', ahead: 2 });
  });

  it('opens the first workspace when none is open yet', () => {
    expect(decide([run(1, 'demo')], [], null, 1)).toMatchObject({ start: [1], open: 'demo' });
  });

  it('compares workspace names as --workspace does', () => {
    expect(workspaceKey('  Project A ')).toBe(workspaceKey('project a'));
    expect(decide([run(1, workspaceKey('DEMO'))], [RUNNING], 'demo', 2).start).toEqual([1]);
  });
});
