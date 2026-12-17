import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';

import { NUMBER_DATA_MODEL_SELECT_OPTIONS } from '@/settings/data-model/fields/forms/number/constants/NumberDataModelSelectOptions';
import { NUMBER_MAXIMUM_DECIMALS } from '@/settings/data-model/fields/forms/number/constants/NumberMaximumDecimals';
import { type SettingsNumberFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { getDecimalsFieldAi } from '@/settings/data-model/fields/forms/utils/getDecimalsFieldAi';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_NUMBER_FIELD_FORM_DEFINITION = {
  type: {
    label: msg`Number type`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate(
        'How the number shows, it does not change the type of the field. percentage shows a stored 0.25 as 25%. shortNumber abbreviates large numbers and has no decimals.',
      ),
      getOptions: () =>
        NUMBER_DATA_MODEL_SELECT_OPTIONS.map(({ value, label }) => ({
          value,
          label: i18n._(label),
        })),
      toAiValue: (numberType) => numberType ?? null,
      fromAiValue: (numberType) =>
        NUMBER_DATA_MODEL_SELECT_OPTIONS.find(
          ({ value }) => value === numberType,
        )?.value,
    },
  },
  decimals: {
    label: msg`Number of decimals`,
    ai: getDecimalsFieldAi(NUMBER_MAXIMUM_DECIMALS),
  },
} as const satisfies SettingsFormDefinition<SettingsNumberFieldForm>;
