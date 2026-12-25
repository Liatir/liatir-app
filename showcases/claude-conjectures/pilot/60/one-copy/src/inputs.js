// The only real files this Plugin accepts, with published sizes, read-pair counts and MD5 values (datasets/60/one-copy.csv).
// Every usable library of each line. H2B4 at generation 62 is left out because its authors excluded it for uneven coverage.
import { LIBRARIES as OTHER, library, event } from '../../other-lines/src/inputs.js';

export const LIBRARIES = {
  ...Object.fromEntries(['ancestor', 'H2B4-119', 'H2C3-122', 'H4A4-61', 'H4A4-118', 'D5C3-45'].map((label) => [label, OTHER[label]])),
  'H4A4-118b': library('SRR23282533', 11469398, '99b6a0100bb30b91acc8d1865ffa44af', 1739547885, 'd7c00cfc569166e8e62ff59eabed99e4', 1925597564),
  'H5A4-67': library('SRR23282527', 29538136, 'f242cafedba2b0709db45763d0ce1157', 3213823442, '37a1719d766cda175817ee62529dddff', 3346298655),
  'H5A4-131': library('SRR23282526', 33703916, 'b871c8275c2b7812d7f4cbdf22cd821d', 3550765010, '0aa8fca1f82a5908da3b631978658783', 3660208576),
  'D2C1-49': library('SRR23282518', 34131143, '36c32c725857b6ae6bdc91384d430718', 3706281872, '14a7c23b0e75ccb3eb8a379ff20fef4f', 3846218588),
  'D2C1-79': library('SRR23282517', 26908381, 'c49cc802a92e352d330e6848e454f0df', 2940029803, 'd08d1a0bfd375783254fc6a9a08e6b62', 3058351869),
  'D5B3-83': library('SRR23282507', 18498407, '6e2b67568e6af5517770d9b07abafac7', 2828551484, '242c12ea85cf9b78034c383c038a4936', 3133294373),
  'P250_C8_E4-1': library('SRR23306601', 70731662, 'a8a51d3175bddb26649c29fea7ba835f', 7969422215, '873ee94e7d1765939434ea092e53b75f', 8227333641),
  'P500_C18_E3-1': library('SRR23306598', 60252576, 'c333631a4a08c4b7cbbf32d527f6e248', 10983432202, 'da68cb1d547b10d8fce89b151856e8f2', 11646987016),
  'P500_C30_E3-1': library('SRR23306596', 43738337, '4470bfbf7e8b85f9daa1faed72b963ec', 4869311193, '0c9df5664439b85601d6f6ff2898b174', 5029732323),
  'P500_C30_E3-2': library('SRR23306597', 21877135, 'c98db84d0096b477169d5dd7701df325', 3332050544, 'bf56ad561785327ea77e9321d9efff4a', 3684254748)
};

// Every single-copy deletion ("DEL") of at least 0.3 Mb that Houtain et al., Table S1 list. Only the primary group
// decides, and each place decides once. H2B4 on chromosome 4 and H2C3 on chromosome 6 are split where they meet a place
// that another line decides or that an earlier test examined.
export const EVENTS = [
  event('P250_C8_E4:6:12.7', 6, 12.7, 13),
  event('P500_C18_E3:1:7.0', 1, 7, 7.4), event('P500_C18_E3:4:3.0', 4, 3, 3.4), event('P500_C18_E3:6:13.0', 6, 13, 14),
  event('P500_C30_E3:1:8.7', 1, 8.7, 9), event('P500_C30_E3:2:7.5', 2, 7.5, 8), event('P500_C30_E3:3:15.0', 3, 15, 15.3), event('P500_C30_E3:5:15.0', 5, 15, 15.5),
  event('H2B4:4:0.51', 4, 0.51, 1),
  event('H4A4:6:7.6', 6, 7.6, 8.3),
  event('H5A4:3:18.5', 3, 18.5, 19.9),
  event('H2C3:6:3.1', 6, 3.1, 4.3),
  event('D2C1:4:0.16', 4, 0.16, 0.51),
  event('D5B3:3:18.5', 3, 18.5, 19.9, 'same place'), event('H2B4:4:0', 4, 0, 0.51, 'same place'), event('P500_C18_E3:6:3.8', 6, 3.8, 4.2, 'same place'),
  event('H2B4:1:15.3', 1, 15.3, 16, 'examined before'), event('H2C3:6:2.4', 6, 2.4, 3.1, 'examined before'), event('D2C1:1:11.0', 1, 11, 12, 'examined before'),
  // Not in the table: an earlier screen found one copy missing here at generation 45 and two copies again at 81.
  event('D5C3:1:10.4', 1, 10.4, 16, 'examined before')
];

// Artificial data: one line that lost a copy from 1.2 to 2.7 Mb, read as two libraries, and two stretches that no line lost.
export const ARTIFICIAL = {
  events: [event('P500_C30_E3:6:1.16', 6, 1.16, 2.74), event('H2B4:6:1.0', 6, 1, 1.1), event('H2B4:6:2.8', 6, 2.8, 2.98)],
  libraries: ['ancestor', 'P500_C30_E3-1', 'P500_C30_E3-2']
};
