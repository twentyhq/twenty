import { SETTINGS_ACCESS_TAB_ID } from '@/application/constants/SettingsAccessTabId';
import { SETTINGS_GENERAL_TAB_ID } from '@/application/constants/SettingsGeneralTabId';
import { SETTINGS_VARIABLES_TAB_ID } from '@/application/constants/SettingsVariablesTabId';

export const RESERVED_SETTINGS_MENU_ITEM_SLUGS = [
  SETTINGS_GENERAL_TAB_ID,
  SETTINGS_ACCESS_TAB_ID,
  SETTINGS_VARIABLES_TAB_ID,
] as const;
