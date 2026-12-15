import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconApps, IconAt } from 'twenty-ui/icon';

import { SETTINGS_APP_PREFERENCES_SECTION_IDS } from '@/settings/app-preferences/constants/SettingsAppPreferencesSectionIds';
import { SETTINGS_APP_PREFERENCES_TAB_IDS } from '@/settings/app-preferences/constants/SettingsAppPreferencesTabIds';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_APP_PREFERENCES_PAGE = {
  path: SettingsPath.AppPreferences,
  label: msg`Apps preferences`,
  Icon: IconApps,
  tabs: {
    [SETTINGS_APP_PREFERENCES_TAB_IDS.APPS]: {
      label: msg`Apps`,
      Icon: IconApps,
    },
    [SETTINGS_APP_PREFERENCES_TAB_IDS.ACCOUNTS]: {
      label: msg`Accounts`,
      Icon: IconAt,
      sections: {
        [SETTINGS_APP_PREFERENCES_SECTION_IDS.ACCOUNTS]: {
          label: msg`Accounts`,
          keywords: [msg`Email`, msg`Calendar`],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
