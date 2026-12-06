import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import {
  IconApps,
  IconHeart,
  IconServer,
  IconSettings2,
  IconSparkles,
  IconVariable,
} from 'twenty-ui/icon';

import { SETTINGS_ADMIN_SECTION_IDS } from '@/settings/admin-panel/constants/SettingsAdminSectionIds';
import { SETTINGS_ADMIN_TABS } from '@/settings/admin-panel/constants/SettingsAdminTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_ADMIN_PAGE = {
  path: SettingsPath.AdminPanel,
  label: msg`Admin Panel`,
  Icon: IconServer,
  tabs: {
    [SETTINGS_ADMIN_TABS.GENERAL]: {
      label: msg`General`,
      Icon: IconSettings2,
      sections: {
        [SETTINGS_ADMIN_SECTION_IDS.ABOUT]: {
          label: msg`About`,
          keywords: [msg`Version`],
          requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
        },
        [SETTINGS_ADMIN_SECTION_IDS.ADMINISTRATORS]: {
          label: msg`Administrators`,
          requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
        },
        [SETTINGS_ADMIN_SECTION_IDS.RECENT_USERS]: {
          label: msg`Recent Users`,
        },
        [SETTINGS_ADMIN_SECTION_IDS.TOP_WORKSPACES]: {
          label: msg`Top Workspaces`,
          requiredAccess: { serverAdminPermission: 'canImpersonate' },
        },
      },
    },
    [SETTINGS_ADMIN_TABS.APPS]: {
      label: msg`Apps`,
      Icon: IconApps,
      requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
    },
    [SETTINGS_ADMIN_TABS.AI]: {
      label: msg`AI`,
      Icon: IconSparkles,
      requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
    },
    [SETTINGS_ADMIN_TABS.CONFIG_VARIABLES]: {
      label: msg`Config`,
      Icon: IconVariable,
      keywords: [msg`Config Variables`],
      requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
    },
    [SETTINGS_ADMIN_TABS.HEALTH_STATUS]: {
      label: msg`Health`,
      Icon: IconHeart,
      keywords: [msg`Health Status`],
      requiredAccess: { serverAdminPermission: 'canAccessFullAdminPanel' },
    },
  },
} as const satisfies SettingsPageDefinition;
