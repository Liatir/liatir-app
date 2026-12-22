// The only files this Plugin accepts, with the sizes and MD5 values published by NCBI and ENA
// (datasets/60/first-test.csv). A file is checked before it is read for anything else.
export const REFERENCE = {
  name: 'GCA_021613535.1_ASM2161353v1_genomic.fna.gz',
  md5: '8226804dded0313675c63ca95de04330',
  bytes: 31640135
};

export const LIBRARIES = {
  'D5C3-45': {
    run: 'SRR23282504', line: 'D5C3', generation: 45,
    r1: { name: 'SRR23282504_1.fastq.gz', md5: '87a27a426e58d858a38b2ffbcba6a56a', bytes: 5128281135 },
    r2: { name: 'SRR23282504_2.fastq.gz', md5: '95e0a79c03e935e5d76692afcb0a0849', bytes: 5339248762 }
  },
  'D5C3-81': {
    run: 'SRR23282503', line: 'D5C3', generation: 81,
    r1: { name: 'SRR23282503_1.fastq.gz', md5: 'b2f3c746df6000d70251848a4ba24888', bytes: 3786431361 },
    r2: { name: 'SRR23282503_2.fastq.gz', md5: 'fc4a2d7cfd2f0b547248a8b0d03ba34a', bytes: 3927546617 }
  },
  'H3C4-68': {
    run: 'SRR23282499', line: 'H3C4', generation: 68,
    r1: { name: 'SRR23282499_1.fastq.gz', md5: '2b63e9f8cc9cc2aeec57baa3ef049d72', bytes: 2717446546 },
    r2: { name: 'SRR23282499_2.fastq.gz', md5: 'ce13507644c1a43020240ac027c4de69', bytes: 2811436095 }
  },
  'H3C4-133': {
    run: 'SRR23282498', line: 'H3C4', generation: 133,
    r1: { name: 'SRR23282498_1.fastq.gz', md5: '0e449950a362d556dcaa61aeba4effca', bytes: 3541302214 },
    r2: { name: 'SRR23282498_2.fastq.gz', md5: '90aeb8b26fde71c706dde9070cf81929', bytes: 3677577228 }
  }
};

export const TEST = ['D5C3-45', 'D5C3-81'];
export const COMPARISON = ['H3C4-68', 'H3C4-133'];
