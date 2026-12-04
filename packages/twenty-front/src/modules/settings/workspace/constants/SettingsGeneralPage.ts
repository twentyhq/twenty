import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconSettings2 } from 'twenty-ui/icon';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { SETTINGS_GENERAL_SECTION_IDS } from '@/settings/workspace/constants/SettingsGeneralSectionIds';
import { SETTINGS_GENERAL_TABS } from '@/settings/workspace/constants/SettingsGeneralTabs';

export const SETTINGS_GENERAL_PAGE = {
  path: SettingsPath.General,
  label: msg`General`,
  Icon: IconSettings2,
  tabs: {
    [SETTINGS_GENERAL_TABS.TABS_IDS.GENERAL]: {
      label: msg`General`,
      Icon: IconSettings2,
      sections: {
        [SETTINGS_GENERAL_SECTION_IDS.PICTURE]: {
          label: msg`Picture`,
          keywords: [msg`Workspace logo`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.NAME]: {
          label: msg`Name`,
          keywords: [msg`Workspace name`],
        },
        [SETTINGS_GENERAL_SECTION_IDS.DANGER_ZONE]: {
          label: msg`Danger zone`,
          keywords: [msg`Delete workspace`],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
