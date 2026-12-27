import { isNull } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';

import { toTextOrNull } from '@/settings-form-ai/utils/toTextOrNull';
import { type SettingsFormFieldAi } from '@/settings/types/SettingsFormDefinition';
import { buildCountries } from '@/ui/input/components/internal/country/utils/buildCountries';
import { applySimpleQuotesToString } from '~/utils/string/applySimpleQuotesToString';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export const getDefaultCountryFieldAi = (
  valueKey: 'countryName' | 'countryCode',
) =>
  ({
    type: 'SELECT',
    isNullable: true,
    description: doNotTranslate('Null for no default country.'),
    getOptions: () =>
      buildCountries().map((country) => ({
        value: country[valueKey],
        label: country.countryName,
      })),
    toAiValue: (country) =>
      toTextOrNull(stripSimpleQuotesFromString(country ?? '')),
    fromAiValue: (aiValue) =>
      isNull(aiValue) ||
      buildCountries().some((country) => country[valueKey] === aiValue)
        ? applySimpleQuotesToString(toTextOrNull(aiValue) ?? '')
        : undefined,
  }) as const satisfies SettingsFormFieldAi<
    string | null | undefined,
    { values: object }
  >;
