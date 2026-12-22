import { definePlugin, field, output } from '@liatir/api';
import { review } from './review.js';
import { Guard } from './read.js';

const file = label => field.file({ label, required: true, accept: ['bin'] });
const plugin = definePlugin({
  inputs: {
    annotations: file('Compressed annotations'),
    models: file('Exon models'),
    transcripts: file('Mature reference transcripts'),
    repeats: file('Repeat annotations'),
    sizes: file('Reference sizes'),
    forward: file('Forward map'),
    reverse: file('Return map'),
    blocks: file('Duplicated blocks'),
    groups: file('Gene groups'),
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
    const report = await review(input);
    const resources = {
      node: process.version, pluginMs: Date.now() - started,
      peakPluginRssKiB: process.resourceUsage().maxRSS
    };
    return {
      summary: { fileName: 'structure.json', content: JSON.stringify(report, null, 2) + '\n' },
      resources: { fileName: 'measurement.json', content: JSON.stringify(resources, null, 2) + '\n' }
    };
  } catch (error) {
    throw new Error(error instanceof Guard ? error.message : 'Masked input rejected');
  }
});
