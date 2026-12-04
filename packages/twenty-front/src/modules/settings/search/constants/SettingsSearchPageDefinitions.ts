import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';
import { SETTINGS_APP_PREFERENCES_PAGE } from '@/settings/app-preferences/constants/SettingsAppPreferencesPage';
import { SETTINGS_APPLICATIONS_PAGE } from '@/settings/applications/constants/SettingsApplicationsPage';
import { SETTINGS_BILLING_PAGE } from '@/settings/billing/constants/SettingsBillingPage';
import { SETTINGS_COMMUNITY_PAGE } from '@/settings/community/constants/SettingsCommunityPage';
import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { SETTINGS_EXPERIENCE_PAGE } from '@/settings/experience/constants/SettingsExperiencePage';
import { SETTINGS_LAYOUT_PAGE } from '@/settings/layout/constants/SettingsLayoutPage';
import { SETTINGS_MEMBERS_PAGE } from '@/settings/members/constants/SettingsMembersPage';
import { SETTINGS_PROFILE_PAGE } from '@/settings/profile/constants/SettingsProfilePage';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';

export const SETTINGS_SEARCH_PAGE_DEFINITIONS: SettingsPageDefinition[] = [
  SETTINGS_DATA_MODEL_PAGE,
  SETTINGS_DEVELOPERS_PAGE,
  SETTINGS_EXPERIENCE_PAGE,
  SETTINGS_GENERAL_PAGE,
  SETTINGS_BILLING_PAGE,
  SETTINGS_MEMBERS_PAGE,
  SETTINGS_AI_PAGE,
  SETTINGS_PROFILE_PAGE,
  SETTINGS_APP_PREFERENCES_PAGE,
  SETTINGS_LAYOUT_PAGE,
  SETTINGS_APPLICATIONS_PAGE,
  SETTINGS_COMMUNICATION_PAGE,
  SETTINGS_COMMUNITY_PAGE,
  SETTINGS_ADMIN_PAGE,
];
