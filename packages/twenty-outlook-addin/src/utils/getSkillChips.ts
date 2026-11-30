import { AUTO_SELECT_MODEL_ID_BY_TIER } from 'twenty-shared/ai';

import { i18n } from '../shared/i18n';
import { type SkillChip } from '../types/SkillChip';

export const getSkillChips = (): SkillChip[] => [
  {
    label: i18n._('Summarize'),
    prompt: i18n._('Summarize this email in a few bullet points.'),
    // Reading one email needs no tools, so the quickest tier is enough
    modelId: AUTO_SELECT_MODEL_ID_BY_TIER.extraFast,
  },
  {
    label: i18n._('Who is the sender?'),
    prompt: i18n._(
      'Find the sender in Twenty and tell me what we know about them and their company.',
    ),
  },
  {
    label: i18n._('Log this email'),
    prompt: i18n._(
      "Add a note to the sender's record in Twenty with a short summary of this email.",
    ),
  },
  {
    label: i18n._('Follow-up task'),
    prompt: i18n._(
      'Create a follow-up task in Twenty for this email, assigned to me.',
    ),
  },
];
