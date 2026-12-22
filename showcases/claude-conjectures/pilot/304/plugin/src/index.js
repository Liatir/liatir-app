import { definePlugin, field, output } from '@liatir/api';
import { inventory, Guard } from './inventory.js';

const plugin = definePlugin({
  inputs: {
    annotations: field.file({ label: 'Compressed annotations', required: true, accept: ['bin'] }),
    index: field.file({ label: 'Compressed position index', required: true, accept: ['bin'] }),
    mode: field.string({ label: 'Input set (fixture or vienna)', required: true })
  },
  outputs: {
    summary: output.file({ label: 'Masked counts', ext: ['json'] }),
    resources: output.file({ label: 'Local measurement', ext: ['json'] })
  }
});

export default plugin.main(async ({ input }) => {
  const started = Date.now();
  try {
    const report = await inventory(input);
    const resources = {
      node: process.version, pluginMs: Date.now() - started,
      peakPluginRssKiB: process.resourceUsage().maxRSS
    };
    return {
      summary: { fileName: 'masked-counts.json', content: JSON.stringify(report, null, 2) + '\n' },
      resources: { fileName: 'measurement.json', content: JSON.stringify(resources, null, 2) + '\n' }
    };
  } catch (error) {
    // Never pass parser messages, line fragments, file contents or sample labels to Jobs.
    throw new Error(error instanceof Guard ? error.message : 'Masked input rejected');
  }
});
