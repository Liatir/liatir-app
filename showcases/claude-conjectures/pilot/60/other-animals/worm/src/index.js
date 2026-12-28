// The wrapper adds one checked accession in its own bundle. Leave the published detector unchanged.
import singleAnimal from '../../../single-animals/src/index.js';
import { ANIMALS } from '../../../single-animals/src/inputs.js';
for (const name of Object.keys(ANIMALS)) delete ANIMALS[name];
ANIMALS['ELEGANS-a']={
  group:'ELEGANS',role:'control',name:'SRR27483171_subreads.fastq.gz',reads:851108,
  md5:'1f2705a789d5b8d2b56e721657b0113e',bytes:10573168933
};
export default singleAnimal;
