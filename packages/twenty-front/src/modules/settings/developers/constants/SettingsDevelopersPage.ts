import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import {
  IconApi,
  IconApps,
  IconCode,
  IconTerminal2,
  IconWebhook,
} from 'twenty-ui/icon';

import { SETTINGS_DEVELOPERS_SECTION_IDS } from '@/settings/developers/constants/SettingsDevelopersSectionIds';
import { SETTINGS_DEVELOPERS_TABS } from '@/settings/developers/constants/SettingsDevelopersTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_DEVELOPERS_PAGE = {
  path: SettingsPath.Developers,
  label: msg`Developers`,
  Icon: IconCode,
  tabs: {
    [SETTINGS_DEVELOPERS_TABS.TABS_IDS.API]: {
      label: msg`API`,
      Icon: IconApi,
      sections: {
        [SETTINGS_DEVELOPERS_SECTION_IDS.DOCUMENTATION]: {
          label: msg`Documentation`,
        },
        [SETTINGS_DEVELOPERS_SECTION_IDS.API_KEYS]: {
          label: msg`API Keys`,
          keywords: [msg`tokens`, msg`authentication`],
        },
      },
    },
    [SETTINGS_DEVELOPERS_TABS.TABS_IDS.WEBHOOKS]: {
      label: msg`Webhooks`,
      Icon: IconWebhook,
      sections: {
        [SETTINGS_DEVELOPERS_SECTION_IDS.WEBHOOKS]: {
          label: msg`Webhooks`,
        },
      },
    },
    [SETTINGS_DEVELOPERS_TABS.TABS_IDS.APPS]: {
      label: msg`Apps`,
      Icon: IconApps,
    },
    [SETTINGS_DEVELOPERS_TABS.TABS_IDS.CLI]: {
      label: msg`CLI`,
      Icon: IconTerminal2,
    },
  },
} as const satisfies SettingsPageDefinition;
