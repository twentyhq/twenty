import { isString } from '@sniptt/guards';

import { SETTINGS_FIELD_TYPE_CONFIGS } from '@/settings/data-model/constants/SettingsFieldTypeConfigs';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';

export const isFieldTypeSupportedInSettings = (
  fieldType: string | null | undefined,
): fieldType is SettingsFieldType =>
  isString(fieldType) && fieldType in SETTINGS_FIELD_TYPE_CONFIGS;
