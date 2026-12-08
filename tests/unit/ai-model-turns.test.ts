import { describe, expect, it } from 'vitest';
import { createAIModelTurns } from '$lib/ai/model-turns';

/** Lets every promise that can settle now settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('AI Model turns', () => {
  it('lets one AI Model run at a time, in the order they asked', async () => {
    const turns = createAIModelTurns();
    const began: string[] = [];
    const first = turns.take('first');
    const second = turns.take('second');
    const third = turns.take('third');
    expect(first.wait).toBeNull();
    void second.wait!.then(() => began.push('second'));
    void third.wait!.then(() => began.push('third'));
    await settle();
    expect(began).toEqual([]);
    expect(['first', 'second', 'third'].map(turns.waiting)).toEqual([false, true, true]);

    first.end();
    first.end(); // a second call does not end the next turn
    await settle();
    expect(began).toEqual(['second']);
    expect(['second', 'third'].map(turns.waiting)).toEqual([false, true]);
    second.end();
    await settle();
    expect(began).toEqual(['second', 'third']);
    third.end();
    // Free again: the next run does not wait.
    expect(turns.take().wait).toBeNull();
  });

  it('skips a run that gave up waiting, without holding up the next one', async () => {
    const turns = createAIModelTurns();
    const first = turns.take();
    const cancelled = turns.take('cancelled');
    let cancelledBegan = false;
    void cancelled.wait!.then(() => { cancelledBegan = true; });
    const next = turns.take('next');
    cancelled.end();
    expect(turns.waiting('cancelled')).toBe(false);
    expect(turns.waiting('next')).toBe(true);
    first.end();
    await next.wait;
    expect(cancelledBegan).toBe(false);
  });
});
