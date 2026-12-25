// The only real files this Plugin accepts, with published sizes, read-pair counts and MD5 values
// (datasets/60/first-test.csv and other-lines.csv). One library per sample: the NovaSeq one where two exist.
// H2B4 at generation 62 is left out because its authors excluded it for uneven coverage.
import { LIBRARIES as FIRST } from '../../two-forms/src/inputs.js';

export { REFERENCE } from '../../plugin/src/inputs.js';
export { LONG_READS } from '../../two-forms/src/inputs.js';

export const library = (run, pairs, md5a, bytesA, md5b, bytesB) => ({
  run, pairs, r1: { name: `${run}_1.fastq.gz`, md5: md5a, bytes: bytesA }, r2: { name: `${run}_2.fastq.gz`, md5: md5b, bytes: bytesB }
});

export const LIBRARIES = {
  ancestor: FIRST.ancestor,
  'H2B4-119': library('SRR23282512', 31640754, '4e203c2c563aa9e3e472bd4f9ae9a58b', 3454615882, '74c9d3c31f74a4f42e2e9a3fa6b0740b', 3583082217),
  'H3A4-65': library('SRR23282501', 33716079, '49c6d073dbacac46a22bd2feb93b534c', 3673607449, '8fd44a03e13ba95a4602fd5e87bfb177', 3813836247),
  'H3A4-129': library('SRR23282500', 25237722, '7767b82e16f3c339e2250848e1220e8b', 2762839383, 'ac6667e9584f648c7f25e4f29f6ccc8d', 2876451477),
  'H4A4-61': library('SRR23282497', 96993239, 'de7feb87f33ba5f27a93a76564167c60', 11184941857, '1423941d8f53cc2270873429689ba1d0', 11860259495),
  'H4A4-118': library('SRR23282532', 91974269, '3ae05a2a19f3a9fd272567b97cf5c3a8', 10401439107, '96197230e4f85ee1f62bd0e4c72bb6e0', 11009853489),
  'H5A2-68': library('SRR23282530', 14599546, 'b42cfc8278d5bb2ad85ab325efb0a9ab', 1606633820, '56642ea65530dcfe78d75ee3deb67814', 1662524637),
  'H5A2-132': library('SRR23282529', 18197822, '4dcca599df074e52868cec44f666dcae', 1995288545, '1e1027f02a9af2416cbadd4594b8def1', 2076459943),
  'H2A3-117': library('SRR23282534', 101788046, 'bf48acfced4b24566c8894df7098ca28', 11755370499, '83277a8c7772d51ca60f50d5c363c114', 12459209313),
  'H2C3-122': library('SRR23282502', 39594866, '596d64250b76e9d27f410c8c628cd715', 4394861907, '5d33b323afea245203f7b6f4769d7a4c', 4498138793),
  'H4C2-128': library('SRR23282531', 47046259, 'ab03902fa8ef86c91dd1b7f183d09553', 5299985191, '93bde6a4404cddfa70f876eeb9e367ab', 5486287898),
  'D2B3-50': library('SRR23282521', 93898692, '1d25951f978c556fec87f50b4bd71507', 10556952691, 'b3265efb6ff2555111d238dc158129e9', 11149253291),
  'D2B3-84': library('SRR23282519', 52708433, 'f72269835e8bc46833095f7e42f782d1', 5763833002, '1ea9e64ef9fc3ff4630e44736cd0be8c', 6015803402),
  'D2C3-42': library('SRR23282516', 30511799, '1e17b308ea9b666319eb62f50d9da07b', 3307022513, 'd7b0b0daf9fed4b401feb1f083c3ffab', 3435628837),
  'D2C3-75': library('SRR23282515', 25339435, 'c96b073ee83c3fd904a8170f84e82d78', 2702515396, 'fefae0e393ab3120ef44939a53212cae', 2813080296),
  'D4B4-51': library('SRR23282509', 43471953, 'dd34d96367864f68f714b98bdd061cf9', 4766150489, '0f7ff912bda34b16335d80824f2e97d9', 4970047211),
  'D4B4-87': library('SRR23282508', 33221823, '3b3c3f2aab1393c2dd4422a32af7930d', 3554060087, '9f8367edda84f20377709122f6ea0d5b', 3689699704),
  'D5C3-45': library('SRR23282504', 46887983, '87a27a426e58d858a38b2ffbcba6a56a', 5128281135, '95e0a79c03e935e5d76692afcb0a0849', 5339248762),
  'D5C3-81': library('SRR23282503', 35167863, 'b2f3c746df6000d70251848a4ba24888', 3786431361, 'fc4a2d7cfd2f0b547248a8b0d03ba34a', 3927546617),
};

const CONTIG = { 1: 'CP075493.1', 2: 'CP075495.1', 3: 'CP075492.1', 4: 'CP075496.1', 5: 'CP075494.1', 6: 'CP075497.1' };
export const event = (id, chromosome, from, to, group = 'primary') => ({
  id, line: id.split(':')[0], contig: CONTIG[chromosome], start: Math.round(from * 1e6), stop: Math.round(to * 1e6), group
});

// Every copy-neutral loss ("LOH") of at least 0.3 Mb that Houtain et al., Table S1 list for the long-term lines.
// Only the primary group decides: lines other than D5C3, outside the stretch examined in the first test.
export const EVENTS = [
  event('H2B4:3:6.0', 3, 6, 6.4), event('H2B4:3:10.9', 3, 10.9, 11.3), event('H2B4:4:10.25', 4, 10.25, 10.65), event('H2B4:4:11.0', 4, 11, 11.6),
  event('H3A4:3:3.35', 3, 3.35, 3.9), event('H3A4:3:4.4', 3, 4.4, 4.9), event('H3A4:4:0', 4, 0, 0.35),
  event('H4A4:3:10.95', 3, 10.95, 12.5),
  event('H5A2:5:15.75', 5, 15.75, 17),
  event('H2A3:6:3.2', 6, 3.2, 3.6),
  event('H2C3:1:12.8', 1, 12.8, 13.4),
  event('H4C2:1:11.0', 1, 11, 11.6), event('H4C2:2:1.3', 2, 1.3, 1.9),
  event('D2B3:1:14.7', 1, 14.7, 16), event('D2B3:1:0.4', 1, 0.4, 2.7),
  event('D2C3:6:4.2', 6, 4.2, 4.9),
  event('D4B4:1:5.9', 1, 5.9, 6.25),
  event('D5C3:1:10.4', 1, 10.4, 16, 'same line'), event('D5C3:4:0', 4, 0, 0.5, 'same line'), event('D5C3:6:3.6', 6, 3.6, 4, 'same line'),
  event('D2B3:6:0', 6, 0, 3.1, 'same stretch'), event('H2B4:6:1.8', 6, 1.8, 2.15, 'same stretch'), event('H2A3:6:1.65', 6, 1.65, 1.95, 'same stretch'),
  event('D5C3:6:1.0', 6, 1, 3, 'repeat')
];
// Artificial data covers one stretch of one line.
export const ARTIFICIAL = [event('D5C3:6:1.0', 6, 1, 3)];
