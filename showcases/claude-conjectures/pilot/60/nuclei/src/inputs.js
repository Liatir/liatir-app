// The only real files this Plugin accepts, with published sizes and MD5 values (datasets/60/nuclei.csv).
export { REFERENCE } from '../../plugin/src/inputs.js';
export { LONG_READS } from '../../single-eggs/src/inputs.js';

// Contacts inside the nuclei of the founding clone. `pairs` proves that the library was read to its end. The archive counts
// 55,464,776 records, because 2,598 long single sequences lie in a third file, which has no contacts and is not used.
export const CONTACTS = {
  run: 'SRR13348925', pairs: 55462178,
  r1: { name: 'SRR13348925_1.fastq.gz', md5: '74a543cfa60b5c495479ba355f8f4e5a', bytes: 2436028463 },
  r2: { name: 'SRR13348925_2.fastq.gz', md5: '1b531ef7b55b59ee682cbdb774f45ddd', bytes: 2401670758 }
};
