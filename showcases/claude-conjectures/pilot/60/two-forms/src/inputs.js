// The only real files this Plugin accepts, with published sizes and MD5 values (datasets/60/first-test.csv).
// `pairs` proves that a library was read to its end: the ENA count, equal to step 1's own count for the descendants.
import { LIBRARIES as DESCENDANTS } from '../../plugin/src/inputs.js';

export { REFERENCE } from '../../plugin/src/inputs.js';

export const LONG_READS = {
  name: 'SRR35653256_subreads.fastq.gz', md5: 'fa3268d0c5e4f590cef29e68f6bf1c44', bytes: 26905274098
};

export const LIBRARIES = {
  ancestor: {
    run: 'SRR13348929', line: 'GC047403', generation: 0, pairs: 71075556,
    r1: { name: 'SRR13348929_1.fastq.gz', md5: '3b980323cff24e76ca23e4978a6f34eb', bytes: 13003698922 },
    r2: { name: 'SRR13348929_2.fastq.gz', md5: '00577944b32ce2e36a7d7c51a0fb92a2', bytes: 13750675540 }
  },
  ...Object.fromEntries(Object.entries({ 'D5C3-45': 46887983, 'D5C3-81': 35167863, 'H3C4-68': 25153213, 'H3C4-133': 32613160 })
    .map(([label, pairs]) => [label, { ...DESCENDANTS[label], pairs }]))
};

// Biallelic SNPs of step 1 (scratch/markers/snps.tsv) and the median window depths of its summary.
export const SNPS_SHA256 = '414b5330798db276d049aeab645fda4ce95e4da3d944a7f986ca46736a3dc4b9';
export const SNP_COLUMNS = ['D5C3-45', 'D5C3-81', 'H3C4-68', 'H3C4-133'];
export const MEDIAN_DEPTH = { 'D5C3-45': 201.35, 'D5C3-81': 160.92, 'H3C4-68': 114.86, 'H3C4-133': 131.67 };
