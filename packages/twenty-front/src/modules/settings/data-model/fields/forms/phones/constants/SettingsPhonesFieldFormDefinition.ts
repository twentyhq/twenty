import { msg } from '@lingui/core/macro';

import { type SettingsPhonesFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { getDefaultCountryFieldAi } from '@/settings/data-model/fields/forms/utils/getDefaultCountryFieldAi';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_PHONES_FIELD_FORM_DEFINITION = {
  primaryPhoneCountryCode: {
    label: msg`Default Country Code`,
    ai: getDefaultCountryFieldAi('countryCode'),
  },
} as const satisfies SettingsFormDefinition<SettingsPhonesFieldForm>;
