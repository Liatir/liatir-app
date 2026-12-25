// The only real files this Plugin accepts, with published sizes and MD5 values (datasets/60/long-molecules.csv).
import { event } from '../../other-lines/src/inputs.js';
import { LONG_READS } from '../../two-forms/src/inputs.js';

const nanopore = (run, md5, bytes, reads) => ({ name: `${run}_1.fastq.gz`, md5, bytes, reads, preset: 'map-ont' });
export const LIBRARIES = {
  accurate: { ...LONG_READS, preset: 'map-hifi' },
  'nanopore-1': nanopore('SRR23306593', '0056c25011fc73bfeaa5a0627339cf8b', 94749755619, 5414923),
  'nanopore-2': nanopore('SRR23306595', '3888e25a579b9b04fa362b5cf40dd66c', 30246145197, 1838666)
};
export const NANOPORE = ['nanopore-1', 'nanopore-2'];

// Every loss that Houtain et al., Table S1 list for line P500_C18_E3. "Seen" places were read in its short reads.
export const EVENTS = [
  event('P500_C18_E3:1:7.0', 1, 7, 7.4, 'seen'), event('P500_C18_E3:4:3.0', 4, 3, 3.4, 'seen'),
  event('P500_C18_E3:6:3.8', 6, 3.8, 4.2, 'seen'), event('P500_C18_E3:6:13.0', 6, 13, 14, 'seen'),
  event('P500_C18_E3:1:9.3', 1, 9.3, 9.4, 'new'), event('P500_C18_E3:2:6.3', 2, 6.3, 6.5, 'new'),
  event('P500_C18_E3:3:7.8', 3, 7.8, 8, 'new'), event('P500_C18_E3:3:13.0', 3, 13, 13.2, 'new'),
  event('P500_C18_E3:4:4.8', 4, 4.8, 5, 'new')
];
// Artificial data: a line that lost a copy from 1.2 to 2.7 Mb.
export const ARTIFICIAL = [event('P500_C18_E3:6:1.16', 6, 1.16, 2.74, 'new')];
