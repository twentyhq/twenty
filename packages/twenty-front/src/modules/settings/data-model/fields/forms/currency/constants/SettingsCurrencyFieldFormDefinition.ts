import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { CurrencyCode } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';

import { CURRENCY_MAXIMUM_DECIMALS } from '@/object-record/record-field/ui/constants/CurrencyMaximumDecimals';
import { CURRENCY_FORMAT_SELECT_OPTIONS } from '@/settings/data-model/fields/forms/currency/constants/CurrencyFormatSelectOptions';
import { type SettingsCurrencyFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { getDecimalsFieldAi } from '@/settings/data-model/fields/forms/utils/getDecimalsFieldAi';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';
import { CURRENCIES } from '@/ui/input/components/internal/currency/constants/Currencies';
import { applySimpleQuotesToString } from '~/utils/string/applySimpleQuotesToString';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export const SETTINGS_CURRENCY_FIELD_FORM_DEFINITION = {
  currencyCode: {
    label: msg`Default Value`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate('The currency new amounts get by default.'),
      getOptions: () =>
        CURRENCIES.map(({ value, label }) => ({ value, label })),
      toAiValue: (currencyCode) =>
        stripSimpleQuotesFromString(
          currencyCode ?? applySimpleQuotesToString(CurrencyCode.USD),
        ),
      fromAiValue: (aiValue) =>
        Object.values(CurrencyCode)
          .map((currencyCode) => applySimpleQuotesToString(currencyCode))
          .find(
            (currencyCode) =>
              stripSimpleQuotesFromString(currencyCode) === aiValue,
          ),
    },
  },
  format: {
    label: msg`Format`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate(
        'short abbreviates large amounts and has no decimals.',
      ),
      getOptions: () =>
        CURRENCY_FORMAT_SELECT_OPTIONS.map(({ value, label }) => ({
          value,
          label: i18n._(label),
        })),
      toAiValue: (format) => format ?? null,
      fromAiValue: (format) =>
        CURRENCY_FORMAT_SELECT_OPTIONS.find(({ value }) => value === format)
          ?.value,
    },
  },
  decimals: {
    label: msg`Number of decimals`,
    ai: getDecimalsFieldAi(CURRENCY_MAXIMUM_DECIMALS),
  },
} as const satisfies SettingsFormDefinition<SettingsCurrencyFieldForm>;
