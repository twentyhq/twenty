import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconApps, IconShoppingBag } from 'twenty-ui/icon';

import { SETTINGS_APPLICATIONS_TABS } from '@/settings/applications/constants/SettingsApplicationsTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_APPLICATIONS_PAGE = {
  path: SettingsPath.Applications,
  label: msg`Apps`,
  Icon: IconApps,
  tabs: {
    [SETTINGS_APPLICATIONS_TABS.TABS_IDS.MARKETPLACE]: {
      label: msg`Marketplace`,
      Icon: IconShoppingBag,
    },
    [SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED]: {
      label: msg`Installed`,
      Icon: IconApps,
    },
  },
} as const satisfies SettingsPageDefinition;
