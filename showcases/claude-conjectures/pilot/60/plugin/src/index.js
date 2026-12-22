import { definePlugin, field, output } from '@liatir/api';
import { mapLibrary } from './map.js';
import { scoreMarkers } from './markers.js';
import { Guard } from './tools.js';

const plugin = definePlugin({
  inputs: {
    stage: field.string({ label: 'Stage: map or markers', required: true }),
    scratch: field.string({ label: 'Working directory for large intermediate files', required: true }),
    reference: field.file({ label: 'Reference genome (GCA_021613535.1 .fna.gz)', accept: ['fasta.gz'] }),
    readsR1: field.file({ label: 'Reads R1 (map stage)', accept: ['fastq.gz'] }),
    readsR2: field.file({ label: 'Reads R2 (map stage)', accept: ['fastq.gz'] }),
    label: field.string({ label: 'Library label, such as D5C3-45 (map stage)' }),
    threads: field.number({ label: 'Threads', default: 6 })
  },
  outputs: {
    summary: output.file({ label: 'Summary', ext: ['json'] }),
    table: output.file({ label: 'Table', ext: ['tsv'] })
  }
});

export default plugin.main(async ({ input, Liatir }) => {
  const started = Date.now();
  if (!input.scratch?.startsWith('/')) throw new Guard('scratch must be an absolute path');
  let result;
  if (input.stage === 'map') {
    if (!input.reference) throw new Guard('The map stage needs the reference');
    result = await mapLibrary(Liatir, input);
  } else if (input.stage === 'markers') {
    result = await scoreMarkers(Liatir, input);
  } else {
    throw new Guard(`Unknown stage ${input.stage}`);
  }
  result.summary.plugin = { name: 'liatir-60-chromosome-6', version: '1.0.3', node: process.version };
  result.summary.wallSeconds = Math.round((Date.now() - started) / 1000);
  const name = result.summary.stage === 'map' ? `map-${input.label}` : 'markers';
  return {
    summary: { fileName: `${name}.json`, content: JSON.stringify(result.summary, null, 2) + '\n' },
    table: { fileName: `${name}.tsv`, content: result.table }
  };
});
