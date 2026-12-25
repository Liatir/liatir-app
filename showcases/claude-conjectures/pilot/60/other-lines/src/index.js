import { field } from '@liatir/api';
import { createStudy } from './stages.js';
import { AREAS, FOLLOW_UP } from './rules.js';
import { LIBRARIES, EVENTS, ARTIFICIAL } from './inputs.js';
import { confirm, decide } from './decide.js';

export default createStudy({
  folder: 'other-lines',
  title: '60 other lines',
  plugin: { name: 'liatir-60-other-lines', version: '1.2.0' },
  limits: AREAS,
  libraries: LIBRARIES,
  events: EVENTS,
  artificial: { events: ARTIFICIAL, libraries: ['ancestor', 'D5C3-45', 'D5C3-81'] },
  extraInputs: { followUp: field.boolean({ label: 'Second analysis: decide from two measurable lines (confirm, count and decide stages)', default: false }) },
  variant: (input, synthetic) => (input.followUp ? { suffix: '-follow-up', decision: FOLLOW_UP }
    : { decision: { minLines: synthetic ? 1 : AREAS.minLines, lineShare: AREAS.lineShare } }),
  confirm,
  decide
});
