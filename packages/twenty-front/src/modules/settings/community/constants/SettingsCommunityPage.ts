import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconUsers } from 'twenty-ui/icon';

import { SETTINGS_COMMUNITY_SECTION_IDS } from '@/settings/community/constants/SettingsCommunitySectionIds';
import { SETTINGS_COMMUNITY_TAB_ID } from '@/settings/community/constants/SettingsCommunityTabId';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_COMMUNITY_PAGE = {
  path: SettingsPath.Community,
  label: msg`Community`,
  Icon: IconUsers,
  tabs: {
    [SETTINGS_COMMUNITY_TAB_ID]: {
      label: msg`Community`,
      Icon: IconUsers,
      sections: {
        [SETTINGS_COMMUNITY_SECTION_IDS.JOIN_THE_COMMUNITY]: {
          label: msg`Join the community`,
          keywords: [msg`Discord`, msg`Twitter`],
        },
        [SETTINGS_COMMUNITY_SECTION_IDS.PARTNERS]: {
          label: msg`Partners`,
        },
        [SETTINGS_COMMUNITY_SECTION_IDS.FEATURES]: {
          label: msg`Features`,
          keywords: [msg`Changelog`, msg`Lab`],
        },
      },
    },
  },
} as const satisfies SettingsPageDefinition;
