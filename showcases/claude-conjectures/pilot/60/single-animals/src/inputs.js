// The only real files this Plugin accepts, with published sizes, MD5 values and read counts (datasets/60/single-animals.csv).
import { LONG_READS } from '../../two-forms/src/inputs.js';

const animal = (group, role, run, md5, bytes, reads) => ({ group, role, name: `${run}.fastq.gz`, md5, bytes, reads });
// The first animal of a group gives the genome and the sites. The others only answer.
export const ANIMALS = {
  'AUS9-a': animal('AUS9', 'trial', 'ERR15551155', '48626374a45006d3b8ebdb5bdb567713', 4621341056, 2544675),
  'SVEN1-a': animal('SVEN1', 'trial', 'ERR15611238', '6c72b1ce2eeabae4c145026736ab4066', 3572215669, 1666326),
  'VAGA-a': { ...LONG_READS, group: 'VAGA', role: 'trial' },
  'NORD6-a': animal('NORD6', 'finds', 'ERR15551156', '6c3efda1967a573696193c14e262a03f', 5583896328, 2334165),
  'NORD6-b': animal('NORD6', 'decides', 'ERR15551149', 'e01f657923f4a928ab1febe68f5636fa', 5213761763, 2280007),
  'NORD6-c': animal('NORD6', 'decides', 'ERR15551150', '754dd09bd86225ccfec12327457d8d85', 4934364052, 2417416),
  'NORD6-d': animal('NORD6', 'decides', 'ERR15551152', '365424955a615067023c3b272d724948', 4326811729, 2376409),
  'LONGA1-a': animal('LONGA1', 'finds', 'ERR15551154', 'cf15af8ade954967545a183437e2e307', 4980457219, 2499686),
  'LONGA1-b': animal('LONGA1', 'decides', 'ERR15551147', 'bb9c033eb0f7eaea50b8835231882e86', 5761565795, 2157906),
  'LONGA1-c': animal('LONGA1', 'decides', 'ERR15551157', '0b7a1d60366af478005165f4fb4b864d', 4161180926, 1672897),
  'LONGA1-d': animal('LONGA1', 'decides', 'ERR15611235', '28b6ea8544fa42378740df168b7a4d8b', 3798954716, 1629133),
  'AUS7-a': animal('AUS7', 'finds', 'ERR15551151', 'd39257e813ba1838bb4f5fbf7000e245', 6238922376, 2446391),
  'AUS7-b': animal('AUS7', 'decides', 'ERR15611236', '9bf7b5976a9ffe7b0297c97d5e9eec97', 3542506058, 1640318),
  'AUS7-c': animal('AUS7', 'decides', 'ERR15611234', '9673187579e2fe49342a242d79c3413e', 3269284085, 1270798),
  'TARDI-a': animal('TARDI', 'finds', 'ERR15551148', '10079d7cc26a8b739ed8982349b2f903', 4628235849, 2570669),
  'TARDI-b': animal('TARDI', 'comparison', 'ERR15611237', 'fe67d634d9a5198e2c86e2d3481f1bd8', 3624218318, 1765128)
};
// Artificial animals carry any other name: group, then a letter.
export const animalOf = (label, synthetic) => (synthetic ? { group: label.split('-')[0], role: label.endsWith('-a') ? 'finds' : 'decides' } : ANIMALS[label]);
