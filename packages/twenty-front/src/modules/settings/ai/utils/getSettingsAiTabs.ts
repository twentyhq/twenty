import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';
import { SETTINGS_AI_TABS } from '@/settings/ai/constants/SettingsAiTabs';
import { t } from '@lingui/core/macro';
import { IconLayoutDashboard } from 'twenty-ui/icon';

export const getSettingsAiTabs = (isInboxEnabled: boolean) => [
  ...(isInboxEnabled
    ? [
        {
          id: SETTINGS_AI_TABS.TABS_IDS.OVERVIEW,
          title: t`Overview`,
          Icon: IconLayoutDashboard,
        },
      ]
    : []),
  ...Object.entries(SETTINGS_AI_PAGE.tabs).map(([id, tab]) => ({
    id,
    title: t(tab.label),
    Icon: tab.Icon,
  })),
];
