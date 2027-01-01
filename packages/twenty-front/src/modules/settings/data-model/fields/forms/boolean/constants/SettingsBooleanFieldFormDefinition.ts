import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';

import { SETTINGS_FORM_AI_BOOLEAN_FIELD } from '@/settings-form-ai/constants/SettingsFormAiBooleanField';
import { type SettingsBooleanFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_BOOLEAN_FIELD_FORM_DEFINITION = {
  defaultValue: {
    label: msg`Default Value`,
    ai: {
      ...SETTINGS_FORM_AI_BOOLEAN_FIELD,
      description: doNotTranslate('The value new records get by default.'),
      toAiValue: (defaultValue) => String(defaultValue ?? true),
    },
  },
} as const satisfies SettingsFormDefinition<SettingsBooleanFieldForm>;
