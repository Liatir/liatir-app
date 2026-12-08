import { expectNoVisibleRuntimeError, navigateInApp, openSandboxWorkspace, reloadLiatirApp, setAppInputValue } from '../support/liatir-app.mjs';

const INPUT = '[data-testid="settings-parallel-runs"]';
const SAVE = '[data-testid="settings-parallel-runs-save"]';

/** Opens Settings and waits until "Commands at the same time" shows `value`, read from the settings file. */
async function expectParallelRuns(browser, value) {
  await navigateInApp(browser, '/settings');
  await (await browser.$(INPUT)).waitForDisplayed({ timeout: 20000 });
  const shown = () => browser.execute((selector) => document.querySelector(selector)?.value, INPUT);
  await browser.waitUntil(async () => (await shown()) === value, {
    timeout: 20000, interval: 200, timeoutMsg: `Commands at the same time never showed ${value}`,
  });
}

async function saveParallelRuns(browser, value) {
  await setAppInputValue(browser, INPUT, value);
  const save = await browser.$(SAVE);
  await save.click();
  return save;
}

export const tests = [
  { name: 'keeps how many commands run at once: one by default, never out of range', async run({ browser, expect }) {
    await openSandboxWorkspace(browser);
    await expectParallelRuns(browser, '1');

    await saveParallelRuns(browser, '0');
    // Looked up afresh each time: an element found once keeps its id after it leaves the page.
    const error = () => browser.$('[data-testid="settings-parallel-runs-error"]');
    await (await error()).waitForDisplayed({ timeout: 10000 });
    expect(await (await error()).getText()).toContain('from 1 to 64');

    const save = await saveParallelRuns(browser, '4');
    await browser.waitUntil(async () => (await save.getText()).includes('Saved'), { timeout: 10000, interval: 100 });
    expect(await (await error()).isExisting()).toBe(false);
    // Kept: a new document reads it back from the settings file.
    await reloadLiatirApp(browser);
    await openSandboxWorkspace(browser);
    await expectParallelRuns(browser, '4');
    await expectNoVisibleRuntimeError(browser);

    // Back to the default, for the specs that follow.
    const reset = await saveParallelRuns(browser, '1');
    await browser.waitUntil(async () => (await reset.getText()).includes('Saved'), { timeout: 10000, interval: 100 });
  } },
];
