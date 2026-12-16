import { t } from '@lingui/core/macro';
import { isNonEmptyString, isString, isUndefined } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';
import { type SettingsSkillFormValues } from '~/pages/settings/ai/types/SettingsSkillFormValues';

export type SkillSettingsFormAiValues = Pick<
  SettingsSkillFormValues,
  'label' | 'icon' | 'description' | 'content'
>;

export const buildSkillSettingsFormAiIntegration = ({
  values,
  onUpdate,
}: {
  values: SkillSettingsFormAiValues;
  onUpdate: (update: Partial<SkillSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const markdownContent = tipTapDocumentToMarkdown(values.content);

  return {
    formType: SettingsFormAiFormType.SKILL,
    examplePrompt: t`What should this skill teach agents?`,
    editableFields: [
      { name: 'label', label: t`Name`, type: 'TEXT', isNullable: false },
      { name: 'icon', label: t`Icon`, type: 'ICON', isNullable: false },
      {
        name: 'description',
        label: t`Description`,
        description: doNotTranslate('One sentence on when to use the skill.'),
        type: 'TEXT',
        isNullable: true,
      },
      {
        name: 'content',
        label: t`Instructions`,
        description: doNotTranslate('What the agent reads, in Markdown.'),
        type: 'TEXT',
        isNullable: false,
      },
    ],
    values: {
      label: values.label,
      icon: values.icon,
      description: isNonEmptyString(values.description)
        ? values.description
        : null,
      content: isNonEmptyString(markdownContent) ? markdownContent : null,
    },
    validationErrors: [],
    context: {},
    onUpdate: (update) =>
      onUpdate({
        ...(isNonEmptyString(update.label) && { label: update.label }),
        ...(isNonEmptyString(update.icon) && { icon: update.icon }),
        ...(!isUndefined(update.description) && {
          description: isString(update.description) ? update.description : '',
        }),
        ...(isNonEmptyString(update.content) && { content: update.content }),
      }),
  };
};
