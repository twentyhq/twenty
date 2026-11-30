export const SETTINGS_NATIVE_PAGE_KEYS = [
  'settingsProfile',
  'settingsExperience',
  'settingsAppPreferences',
  'settingsGeneral',
  'settingsDataModel',
  'settingsLayout',
  'settingsMembers',
  'settingsBilling',
  'settingsDevelopers',
  'settingsApplications',
  'settingsAi',
  'settingsCommunication',
] as const;

export const NATIVE_PAGE_KEYS = [
  'workflows',
  'agents',
  ...SETTINGS_NATIVE_PAGE_KEYS,
] as const;

export type NativePageKey = (typeof NATIVE_PAGE_KEYS)[number];
