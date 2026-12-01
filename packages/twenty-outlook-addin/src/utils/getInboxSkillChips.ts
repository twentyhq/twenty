import { i18n } from '../shared/i18n';
import { type SkillChip } from '../types/SkillChip';

export const getInboxSkillChips = (): SkillChip[] => [
  {
    label: i18n._('Draft an email'),
    prompt: i18n._(
      'Draft an email to the person this conversation is about, based on its latest messages.',
    ),
  },
  {
    label: i18n._('Summarize'),
    prompt: i18n._('Summarize this conversation in a few bullet points.'),
  },
  {
    label: i18n._('Next steps'),
    prompt: i18n._('What should I do next about this conversation?'),
  },
];
