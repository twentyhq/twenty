import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { SETTINGS_EXPERIENCE_PAGE } from '@/settings/experience/constants/SettingsExperiencePage';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_SEARCH_PAGE_DEFINITIONS: SettingsPageDefinition[] = [
  SETTINGS_DATA_MODEL_PAGE,
  SETTINGS_DEVELOPERS_PAGE,
  SETTINGS_EXPERIENCE_PAGE,
];
