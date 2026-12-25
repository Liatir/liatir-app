import { field } from '@liatir/api';
import { createStudy } from '../../other-lines/src/stages.js';
import { LIMITS, FOLLOW_UP } from './rules.js';
import { LIBRARIES, EVENTS, ARTIFICIAL } from './inputs.js';
import { confirm, decide } from './decide.js';

export default createStudy({
  folder: 'one-copy',
  title: '60 one copy',
  plugin: { name: 'liatir-60-one-copy', version: '1.1.0' },
  limits: LIMITS,
  libraries: LIBRARIES,
  events: EVENTS,
  artificial: ARTIFICIAL,
  extraInputs: { followUp: field.boolean({ label: 'Second analysis: decide from two measurable lines (confirm, count and decide stages)', default: false }) },
  variant: (input, synthetic) => (input.followUp ? { suffix: '-follow-up', decision: FOLLOW_UP }
    : synthetic ? { decision: { minLines: 1, minCandidates: 1 } } : {}),
  confirm,
  decide
});
