import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconUserCircle } from 'twenty-ui/icon';

import { SETTINGS_PROFILE_SECTION_IDS } from '@/settings/profile/constants/SettingsProfileSectionIds';
import { SETTINGS_PROFILE_TAB_ID } from '@/settings/profile/constants/SettingsProfileTabId';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_PROFILE_PAGE = {
  path: SettingsPath.ProfilePage,
  label: msg`Profile`,
  Icon: IconUserCircle,
  tabs: {
    [SETTINGS_PROFILE_TAB_ID]: {
      label: msg`Profile`,
      Icon: IconUserCircle,
      sections: {
        [SETTINGS_PROFILE_SECTION_IDS.PICTURE]: {
          label: msg`Picture`,
          keywords: [msg`Avatar`],
        },
        [SETTINGS_PROFILE_SECTION_IDS.NAME]: {
          label: msg`Name`,
        },
        [SETTINGS_PROFILE_SECTION_IDS.EMAIL]: {
          label: msg`Email`,
        },
        [SETTINGS_PROFILE_SECTION_IDS.TWO_FACTOR_AUTHENTICATION]: {
          label: msg`Two Factor Authentication`,
          keywords: [msg`2FA`],
        },
        [SETTINGS_PROFILE_SECTION_IDS.DANGER_ZONE]: {
          label: msg`Danger zone`,
          keywords: [msg`Delete account`],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
