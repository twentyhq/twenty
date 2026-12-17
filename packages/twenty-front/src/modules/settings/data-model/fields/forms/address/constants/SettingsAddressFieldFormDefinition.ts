import { msg } from '@lingui/core/macro';

import { type SettingsAddressFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { getDefaultCountryFieldAi } from '@/settings/data-model/fields/forms/utils/getDefaultCountryFieldAi';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_ADDRESS_FIELD_FORM_DEFINITION = {
  addressCountry: {
    label: msg`Default Country`,
    ai: getDefaultCountryFieldAi('countryName'),
  },
  subFields: {
    label: msg`Sub-Fields`,
    ai: 'NOT_FILLED',
  },
} as const satisfies SettingsFormDefinition<SettingsAddressFieldForm>;
