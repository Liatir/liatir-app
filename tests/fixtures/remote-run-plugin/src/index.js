// Dependency-free, as the pipeline settlement fixture. Its report names the user it ran as, which
// tells a run on the server from one on this computer.
import { readFileSync } from 'node:fs';
import { userInfo } from 'node:os';

export default {
  __liatirPlugin: true,
  inputs: {
    sample: { type: 'file', label: 'Sample', required: true },
    delayMs: { type: 'number', label: 'Delay (ms)', default: 0 },
  },
  outputs: {
    report: { type: 'file', label: 'Report', ext: ['json'] },
  },
  async run(input) {
    await new Promise((resolve) => setTimeout(resolve, Number(input.delayMs ?? 0)));
    return {
      report: {
        fileName: 'remote-run.json',
        content: JSON.stringify({ user: userInfo().username, sample: readFileSync(input.sample, 'utf8') }),
      },
    };
  },
};
