/**
 * Lets one AI Model run at a time in this Liatir, in the order they ask.
 *
 * Two AI Models on one GPU usually crash for lack of memory instead of just going slower, and with
 * the crash goes the work of both. So every AI Model run waits for the one before it to finish: a
 * pipeline step, a run started from the model's page, a `liatir` command, whatever else runs at once.
 * The turn covers the model's process only (`runAIPython`), not the work a step does around it.
 * See `.context/decisions/headless-cli-linux-only.md`.
 */

/** What a run that waits for its turn says in its log. */
export const AI_MODEL_WAIT_MESSAGE = 'Waiting for another AI Model to finish.';

/** The Job a run is listed as while it waits. It makes no Result: the run's own Job, after it, does. */
export const AI_MODEL_WAIT_JOB = 'ai-model-turn';

export interface AIModelTurn {
  /** Resolves when the turn comes; `null` when it came at once. */
  wait: Promise<void> | null;
  /** Ends the turn, or gives up waiting for it. Calling it again does nothing. */
  end(): void;
}

export function createAIModelTurns() {
  /** The run whose turn it is, then those waiting. */
  const line: { runId?: string; begin: () => void }[] = [];

  return {
    /** Takes the next turn, for the execution run `runId`. */
    take(runId?: string): AIModelTurn {
      const place = { runId, begin: () => {} };
      const turn = new Promise<void>((resolve) => { place.begin = resolve; });
      line.push(place);
      return {
        wait: line[0] === place ? null : turn,
        end() {
          const index = line.indexOf(place);
          if (index < 0) return;
          line.splice(index, 1);
          if (index === 0) line[0]?.begin();
        },
      };
    },

    /** Whether the execution run `runId` waits for its turn now. */
    waiting(runId: string): boolean {
      return line.slice(1).some((place) => place.runId === runId);
    },
  };
}

export const aiModelTurns = createAIModelTurns();
