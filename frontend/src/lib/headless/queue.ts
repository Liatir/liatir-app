/**
 * Which `liatir` commands the background Liatir starts now, and which wait.
 *
 * - A run, an import or an install takes a place, and at most `limit` places are taken at once:
 *   the parallel-runs setting, 1 by default. They start in the order they arrived.
 * - `list`, `help`, `settings` and `status` take no place: they only read, or change a setting.
 * - The background Liatir has one workspace open, and opening another cancels the runs in
 *   progress. A command that names another workspace therefore waits until nothing runs. Every
 *   command after one that waits waits too, so none is overtaken forever; only those that take no
 *   place and stay in the open workspace go ahead.
 */

export interface QueuedCommand {
  id: number;
  takesPlace: boolean;
  /** The workspace it names, as {@link workspaceKey} gives it; `null` when it names none. */
  workspace: string | null;
}

export type Wait =
  /** Its turn has not come: `ahead` commands run or wait before it. */
  | { reason: 'turn'; ahead: number }
  /** It names another workspace than the one open, where commands run. */
  | { reason: 'workspace' };

export interface Decision {
  start: number[];
  waits: Map<number, Wait>;
  /** The workspace open once the started commands have opened theirs. */
  open: string | null;
}

/** How workspace names compare: as `liatir --workspace` matches them, ignoring case and spaces around. */
export function workspaceKey(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Decides which queued commands start, given those running, the workspace open and the limit.
 * `queue` is in arrival order.
 */
export function decide(
  queue: readonly QueuedCommand[],
  running: readonly { takesPlace: boolean }[],
  open: string | null,
  limit: number,
): Decision {
  let busy = running.length;
  let places = running.filter((command) => command.takesPlace).length;
  let waitingForPlace = 0;
  let blocked = false;
  const start: number[] = [];
  const waits = new Map<number, Wait>();

  for (const command of queue) {
    if (command.workspace !== null && command.workspace !== open) {
      if (busy === 0 && !blocked) {
        start.push(command.id);
        open = command.workspace;
        busy += 1;
        if (command.takesPlace) places += 1;
      } else {
        waits.set(command.id, { reason: 'workspace' });
        blocked = true;
        if (command.takesPlace) waitingForPlace += 1;
      }
      continue;
    }
    if (!command.takesPlace) {
      start.push(command.id);
      busy += 1;
      continue;
    }
    if (blocked || places >= limit) {
      waits.set(command.id, { reason: 'turn', ahead: places + waitingForPlace });
      blocked = true;
      waitingForPlace += 1;
      continue;
    }
    start.push(command.id);
    places += 1;
    busy += 1;
  }
  return { start, waits, open };
}
