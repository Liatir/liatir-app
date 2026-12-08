/** The second launch of the app in `scripts/run-remote-run-e2e.mjs`, after a run ended without it. */
import { openSandboxWorkspace } from '../support/liatir-app.mjs';
import { waitForResult } from '../support/remote-run.mjs';

export const tests = [
  {
    name: 'brings back the Result of a run that ended on the server while the app was closed',
    requiredEnv: ['LIATIR_REMOTE_E2E_PASSWORD'],
    async run({ browser, expect }) {
      await openSandboxWorkspace(browser);
      const result = await waitForResult(browser, 'resumed');
      expect(result.error).toBeNull();
      expect(result.status).toBe('done');
    },
  },
];
