import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';

import { BOOLEAN_DATA_MODEL_SELECT_OPTIONS } from '@/settings/data-model/fields/forms/boolean/constants/BooleanDataModelSelectOptions';
import { type SettingsBooleanFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_BOOLEAN_FIELD_FORM_DEFINITION = {
  defaultValue: {
    label: msg`Default Value`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate('The value new records get by default.'),
      getOptions: () =>
        BOOLEAN_DATA_MODEL_SELECT_OPTIONS.map(({ value, label }) => ({
          value: String(value),
          label: i18n._(label),
        })),
      toAiValue: (defaultValue) => String(defaultValue ?? true),
      fromAiValue: (defaultValue) =>
        BOOLEAN_DATA_MODEL_SELECT_OPTIONS.find(
          ({ value }) => String(value) === defaultValue,
        )?.value,
    },
  },
} as const satisfies SettingsFormDefinition<SettingsBooleanFieldForm>;
