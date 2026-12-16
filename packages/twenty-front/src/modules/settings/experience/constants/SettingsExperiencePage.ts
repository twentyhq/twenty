import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconColorSwatch } from 'twenty-ui/icon';

import { SETTINGS_EXPERIENCE_SECTION_IDS } from '@/settings/experience/constants/SettingsExperienceSectionIds';
import { SETTINGS_EXPERIENCE_TABS } from '@/settings/experience/constants/SettingsExperienceTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_EXPERIENCE_PAGE = {
  path: SettingsPath.Experience,
  label: msg`Experience`,
  Icon: IconColorSwatch,
  tabs: {
    [SETTINGS_EXPERIENCE_TABS.TABS_IDS.GENERAL]: {
      label: msg`General`,
      Icon: IconColorSwatch,
      sections: {
        [SETTINGS_EXPERIENCE_SECTION_IDS.APPEARANCE]: {
          label: msg`Appearance`,
          keywords: [msg`Theme`, msg`Dark mode`],
        },
        [SETTINGS_EXPERIENCE_SECTION_IDS.INTERFACE]: {
          label: msg`Interface`,
          keywords: [msg`Language`, msg`Scale`],
        },
        [SETTINGS_EXPERIENCE_SECTION_IDS.NAVIGATION]: {
          label: msg`Navigation`,
          keywords: [msg`Side panel`, msg`Full page`],
        },
        [SETTINGS_EXPERIENCE_SECTION_IDS.FORMATS]: {
          label: msg`Formats`,
          keywords: [
            msg`Date format`,
            msg`Time format`,
            msg`Time zone`,
            msg`Number format`,
            msg`Calendar start day`,
          ],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
