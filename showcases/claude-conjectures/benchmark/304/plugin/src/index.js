import { definePlugin, field, output } from '@liatir/api';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { review } from './frozen/review.js';
import { expected } from './frozen/control.js';
import { evaluate } from './score.js';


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
    mode: field.string({ label: 'Artificial test mode', required: true })
  },
  outputs: {
    summary: output.file({ label: 'Masked counts', ext: ['json'] }),
    resources: output.file({ label: 'Local measurement', ext: ['json'] })
  }
});

export default plugin.main(async ({ input }) => {
  const started = Date.now();
  let stage = 'Artificial control identity';
  try {
    if (!['smoke','broken-key','broken-input','full'].includes(input.mode)) throw new Error();
    for (const [k,v] of Object.entries(expected.files)) {
      const file = await readFile(input[k]);
      if (file.length!==v.bytes || createHash('sha256').update(file).digest('hex')!==v.sha256)
        throw new Error();
    }
    stage = 'Frozen comparator';
    const control = await review({...input,mode:'fixture'});
    if (!isDeepStrictEqual(control,expected)) throw new Error();
    stage = 'Artificial panel';
    const report = evaluate(input.mode);
    report.frozenControl = true;
    const resources = {
      node:process.version, pluginMs:Date.now()-started,
      peakPluginRssKiB:process.resourceUsage().maxRSS
    };
    if (resources.peakPluginRssKiB>8*1024*1024) throw new Error();
    return {
      summary:{fileName:'diagnostic.json',content:JSON.stringify(report,null,2)+'\n'},
      resources:{fileName:'measurement.json',content:JSON.stringify(resources,null,2)+'\n'}
    };
  } catch {
    throw new Error(stage+' rejected');
  }
});
