import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';

import { toTextOrNull } from '@/settings-form-ai/utils/toTextOrNull';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';
import { type ValidationRuleForm } from '@/validation-rules/types/ValidationRuleForm';
import { getValidationRuleErrorFields } from '@/validation-rules/utils/getValidationRuleErrorFields';

export const VALIDATION_RULE_FORM_DEFINITION = {
  name: {
    label: msg`Name`,
    ai: { type: 'TEXT', isNullable: false },
  },
  description: {
    label: msg`Description`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      toAiValue: toTextOrNull,
      fromAiValue: toTextOrNull,
    },
  },
  icon: {
    label: msg`Icon`,
    ai: { type: 'ICON', isNullable: false },
  },
  expression: {
    label: msg`Condition`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        'Must be true for a record to be saved. A write that makes it false is rejected.',
      ),
    },
  },
  message: {
    label: msg`Message`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        'What people see when the condition is false.',
      ),
    },
  },
  errorFieldMetadataId: {
    label: msg`Show on`,
    ai: {
      type: 'SELECT',
      isNullable: true,
      description: doNotTranslate(
        'Field the message shows on; null shows it on the whole record.',
      ),
      getOptions: ({ objectMetadataItem, values }) =>
        getValidationRuleErrorFields({
          objectMetadataItem,
          errorFieldMetadataId: values.errorFieldMetadataId,
        }).map(({ id, label }) => ({ value: id, label })),
      toAiValue: toTextOrNull,
      fromAiValue: toTextOrNull,
    },
  },
} as const satisfies SettingsFormDefinition<ValidationRuleForm>;
