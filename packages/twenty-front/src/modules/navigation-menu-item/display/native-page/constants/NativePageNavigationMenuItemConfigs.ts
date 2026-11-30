import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { AppPath, type NativePageKey, SettingsPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import {
  IconAppWindow,
  IconApps,
  IconCode,
  IconColorSwatch,
  IconCreditCard,
  IconHierarchy,
  IconLego,
  IconMessageCircle,
  IconSettings2,
  IconSettingsAutomation,
  IconSparkles,
  IconUserCircle,
  IconUsers,
} from 'twenty-ui/icon';

import { type NativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/types/NativePageNavigationMenuItemConfig';
import { getSettingsNativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/utils/getSettingsNativePageNavigationMenuItemConfig';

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
  settingsProfile: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Profile`,
    Icon: IconUserCircle,
    settingsPath: SettingsPath.ProfilePage,
  }),
  settingsExperience: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Experience`,
    Icon: IconColorSwatch,
    settingsPath: SettingsPath.Experience,
  }),
  settingsAppPreferences: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Apps preferences`,
    Icon: IconApps,
    settingsPath: SettingsPath.AppPreferences,
    requiredPermissionFlag: PermissionFlagType.CONNECTED_ACCOUNTS,
  }),
  settingsGeneral: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`General`,
    Icon: IconSettings2,
    settingsPath: SettingsPath.General,
    requiredPermissionFlag: PermissionFlagType.WORKSPACE,
  }),
  settingsDataModel: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Data model`,
    Icon: IconHierarchy,
    settingsPath: SettingsPath.Objects,
    requiredPermissionFlag: PermissionFlagType.DATA_MODEL,
  }),
  settingsLayout: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Layout`,
    Icon: IconAppWindow,
    settingsPath: SettingsPath.Layout,
    requiredPermissionFlag: PermissionFlagType.LAYOUTS,
  }),
  settingsMembers: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Members`,
    Icon: IconUsers,
    settingsPath: SettingsPath.WorkspaceMembersPage,
    requiredPermissionFlag: PermissionFlagType.WORKSPACE_MEMBERS,
  }),
  settingsBilling: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Billing`,
    Icon: IconCreditCard,
    settingsPath: SettingsPath.Billing,
    requiredPermissionFlag: PermissionFlagType.BILLING,
  }),
  settingsDevelopers: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Developers`,
    Icon: IconCode,
    settingsPath: SettingsPath.Developers,
    requiredPermissionFlag: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  }),
  settingsApplications: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Apps`,
    Icon: IconApps,
    settingsPath: SettingsPath.Applications,
    requiredPermissionFlag: PermissionFlagType.APPLICATIONS,
  }),
  settingsAi: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`AI`,
    Icon: IconSparkles,
    settingsPath: SettingsPath.AI,
    requiredPermissionFlag: PermissionFlagType.AI_SETTINGS,
  }),
  settingsCommunication: getSettingsNativePageNavigationMenuItemConfig({
    label: msg`Communication`,
    Icon: IconMessageCircle,
    settingsPath: SettingsPath.WorkspaceCommunications,
    requiredPermissionFlag: PermissionFlagType.WORKSPACE,
  }),
};
