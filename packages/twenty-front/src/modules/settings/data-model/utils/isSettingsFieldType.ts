import { SETTINGS_FIELD_TYPE_CONFIGS } from '@/settings/data-model/constants/SettingsFieldTypeConfigs';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';

export const isSettingsFieldType = (
  fieldType: string | null | undefined,
): fieldType is SettingsFieldType =>
  typeof fieldType === 'string' && fieldType in SETTINGS_FIELD_TYPE_CONFIGS;
