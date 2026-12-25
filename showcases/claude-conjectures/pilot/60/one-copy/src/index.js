import { createStudy } from '../../other-lines/src/stages.js';
import { LIMITS } from './rules.js';
import { LIBRARIES, EVENTS, ARTIFICIAL } from './inputs.js';
import { confirm, decide } from './decide.js';

export default createStudy({
  folder: 'one-copy',
  title: '60 one copy',
  plugin: { name: 'liatir-60-one-copy', version: '1.0.0' },
  limits: LIMITS,
  libraries: LIBRARIES,
  events: EVENTS,
  artificial: ARTIFICIAL,
  variant: (_, synthetic) => (synthetic ? { decision: { minLines: 1, minCandidates: 1 } } : {}),
  confirm,
  decide
});
