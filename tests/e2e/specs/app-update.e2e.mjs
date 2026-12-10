/** Native Gate 7 proof for the user-controlled updater surface and Job safety boundary. */
import { navigateInApp, openSandboxWorkspace } from '../support/liatir-app.mjs';

export const tests = [{
  name: 'keeps a feedless startup check silent, reports a manual check, and refuses a restart while scientific work is active',
  async run({ browser, expect }) {
    await openSandboxWorkspace(browser);
    await navigateInApp(browser, '/settings');

    const check = await browser.$('[data-testid="app-update-check"]');
    await check.waitForDisplayed({ timeout: 20_000 });
    // The startup check ran on launch; on a build without a feed it must have said nothing.
    expect(await (await browser.$('[data-testid="app-update-notice"]')).isExisting()).toBe(false);
    expect(await (await browser.$('[data-testid="app-update-status"]')).isExisting()).toBe(false);
    expect((await (await browser.$('[data-testid="app-update-startup-toggle"]')).getText()).trim()).toBe('Turn off');
    await check.click();

    // The Store's package has no updater of its own: the Store updates it.
    const explanation = process.env.LIATIR_E2E_PACKAGE_FAMILY
      ? 'updated by the Microsoft Store'
      : 'not configured for this build';
    const status = await browser.$('[data-testid="app-update-status"]');
    await browser.waitUntil(
      async () => (await status.getText()).includes(explanation),
      { timeout: 20_000, timeoutMsg: `The update check did not say that this build is ${explanation}` },
    );

    const restartError = await browser.execute(async () => {
      const api = window.Liatir;
      if (!api) throw new Error('Liatir bridge is unavailable');
      const { jobId } = await api.jobs.beginLogical('Gate 7 restart blocker', {
        label: 'Gate 7 restart blocker',
        kind: 'gate-7-restart-blocker',
      });
      try {
        await api.desktop.app.updates.restart();
        return 'restart unexpectedly succeeded';
      } catch (error) {
        return error instanceof Error ? error.message : String(error);
      } finally {
        await api.jobs.finishLogical(jobId, true);
      }
    });

    expect(restartError).toContain('Wait for 1 running Job to finish or cancel it');
  },
}];
