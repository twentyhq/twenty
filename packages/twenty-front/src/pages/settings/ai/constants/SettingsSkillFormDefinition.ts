import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';
import { type SettingsSkillFormValues } from '~/pages/settings/ai/types/SettingsSkillFormValues';

export const SETTINGS_SKILL_FORM_DEFINITION = {
  label: {
    label: msg`Name`,
    ai: { type: 'TEXT', isNullable: false },
  },
  icon: {
    label: msg`Icon`,
    ai: { type: 'ICON', isNullable: false },
  },
  description: {
    label: msg`Description`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      description: doNotTranslate('One sentence on when to use the skill.'),
    },
  },
  content: {
    label: msg`Instructions`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate('What the agent reads, in Markdown.'),
      toAiValue: (content) => tipTapDocumentToMarkdown(content) || null,
    },
  },
  name: {
    label: msg`API Name`,
    ai: 'NOT_FILLED',
  },
  isLabelSyncedWithName: {
    label: msg`Synchronize Label and API Name`,
    ai: 'NOT_FILLED',
  },
} as const satisfies SettingsFormDefinition<{
  values: SettingsSkillFormValues;
}>;
