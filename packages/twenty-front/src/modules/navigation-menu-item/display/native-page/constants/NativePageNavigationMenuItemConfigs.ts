import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { AppPath, type NativePageKey } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconLego, IconSettingsAutomation } from 'twenty-ui/icon';

import { type NativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/types/NativePageNavigationMenuItemConfig';
import { getSettingsNativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/utils/getSettingsNativePageNavigationMenuItemConfig';
import { SETTINGS_PAGE_DEFINITIONS } from '@/settings/constants/SettingsPageDefinitions';

export const NATIVE_PAGE_NAVIGATION_MENU_ITEM_CONFIGS: Record<
  NativePageKey,
  NativePageNavigationMenuItemConfig
> = {
  workflows: {
    label: msg`Workflows`,
    Icon: IconSettingsAutomation,
    path: getAppPath(AppPath.WorkflowIndexPage),
    activePathPatterns: [
      AppPath.WorkflowIndexPage,
      AppPath.WorkflowCoreShowPage,
    ],
    requiredPermissionFlag: PermissionFlagType.WORKFLOWS,
  },
  agents: {
    label: msg`Agents`,
    Icon: IconLego,
    path: getAppPath(AppPath.AgentIndexPage),
    activePathPatterns: [AppPath.AgentIndexPage, AppPath.AgentShowPage],
    requiredPermissionFlag: PermissionFlagType.AI,
  },
  settingsProfile: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.profile,
  ),
  settingsExperience: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.experience,
  ),
  settingsAppPreferences: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.appPreferences,
  ),
  settingsGeneral: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.general,
  ),
  settingsDataModel: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.dataModel,
  ),
  settingsLayout: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.layout,
  ),
  settingsMembers: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.members,
  ),
  settingsBilling: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.billing,
  ),
  settingsDevelopers: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.developers,
  ),
  settingsApplications: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.applications,
  ),
  settingsAi: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.ai,
  ),
  settingsCommunication: getSettingsNativePageNavigationMenuItemConfig(
    SETTINGS_PAGE_DEFINITIONS.communication,
  ),
};
