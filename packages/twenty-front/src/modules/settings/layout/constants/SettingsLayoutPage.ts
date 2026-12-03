import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconAppWindow } from 'twenty-ui/icon';

import { SETTINGS_LAYOUT_SECTION_IDS } from '@/settings/layout/constants/SettingsLayoutSectionIds';
import { SETTINGS_LAYOUT_TAB_ID } from '@/settings/layout/constants/SettingsLayoutTabId';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_LAYOUT_PAGE = {
  path: SettingsPath.Layout,
  label: msg`Layout`,
  Icon: IconAppWindow,
  tabs: {
    [SETTINGS_LAYOUT_TAB_ID]: {
      label: msg`Layout`,
      Icon: IconAppWindow,
      sections: {
        [SETTINGS_LAYOUT_SECTION_IDS.OVERVIEW]: {
          label: msg`Overview`,
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
