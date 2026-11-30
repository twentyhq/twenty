import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { SettingsPath } from 'twenty-shared/types';
import {
  IconAppWindow,
  IconApps,
  IconCode,
  IconColorSwatch,
  IconCreditCard,
  IconHierarchy,
  IconMessageCircle,
  IconSettings2,
  IconSparkles,
  IconUserCircle,
  IconUsers,
} from 'twenty-ui/icon';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_PAGE_DEFINITIONS = {
  profile: {
    label: msg`Profile`,
    Icon: IconUserCircle,
    path: SettingsPath.ProfilePage,
  },
  experience: {
    label: msg`Experience`,
    Icon: IconColorSwatch,
    path: SettingsPath.Experience,
  },
  appPreferences: {
    label: msg`Apps preferences`,
    Icon: IconApps,
    path: SettingsPath.AppPreferences,
    requiredPermissionFlag: PermissionFlagType.CONNECTED_ACCOUNTS,
  },
  general: {
    label: msg`General`,
    Icon: IconSettings2,
    path: SettingsPath.General,
    requiredPermissionFlag: PermissionFlagType.WORKSPACE,
  },
  dataModel: {
    label: msg`Data model`,
    Icon: IconHierarchy,
    path: SettingsPath.Objects,
    requiredPermissionFlag: PermissionFlagType.DATA_MODEL,
  },
  layout: {
    label: msg`Layout`,
    Icon: IconAppWindow,
    path: SettingsPath.Layout,
    requiredPermissionFlag: PermissionFlagType.LAYOUTS,
  },
  members: {
    label: msg`Members`,
    Icon: IconUsers,
    path: SettingsPath.WorkspaceMembersPage,
    requiredPermissionFlag: PermissionFlagType.WORKSPACE_MEMBERS,
  },
  billing: {
    label: msg`Billing`,
    Icon: IconCreditCard,
    path: SettingsPath.Billing,
    requiredPermissionFlag: PermissionFlagType.BILLING,
  },
  developers: {
    label: msg`Developers`,
    Icon: IconCode,
    path: SettingsPath.Developers,
    requiredPermissionFlag: PermissionFlagType.API_KEYS_AND_WEBHOOKS,
  },
  applications: {
    label: msg`Apps`,
    Icon: IconApps,
    path: SettingsPath.Applications,
    requiredPermissionFlag: PermissionFlagType.APPLICATIONS,
  },
  ai: {
    label: msg`AI`,
    Icon: IconSparkles,
    path: SettingsPath.AI,
    requiredPermissionFlag: PermissionFlagType.AI_SETTINGS,
  },
  communication: {
    label: msg`Communication`,
    Icon: IconMessageCircle,
    path: SettingsPath.WorkspaceCommunications,
    requiredPermissionFlag: PermissionFlagType.WORKSPACE,
  },
} satisfies Record<string, SettingsPageDefinition>;
