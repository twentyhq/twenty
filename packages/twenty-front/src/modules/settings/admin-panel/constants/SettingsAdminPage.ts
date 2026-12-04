import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconServer, IconSettings2 } from 'twenty-ui/icon';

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
        [SETTINGS_ADMIN_SECTION_IDS.RECENT_USERS]: {
          label: msg`Recent Users`,
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
