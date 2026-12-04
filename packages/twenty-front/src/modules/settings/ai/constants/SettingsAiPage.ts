import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import {
  IconBook,
  IconChartBar,
  IconCpu,
  IconSparkles,
  IconTool,
} from 'twenty-ui/icon';

import { SETTINGS_AI_TABS } from '@/settings/ai/constants/SettingsAiTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_AI_PAGE = {
  path: SettingsPath.AI,
  label: msg`AI`,
  Icon: IconSparkles,
  tabs: {
    [SETTINGS_AI_TABS.TABS_IDS.MCP]: {
      label: msg`MCP`,
      Icon: IconSparkles,
    },
    [SETTINGS_AI_TABS.TABS_IDS.MODELS]: {
      label: msg`Models`,
      Icon: IconCpu,
    },
    [SETTINGS_AI_TABS.TABS_IDS.SKILLS]: {
      label: msg`Skills`,
      Icon: IconBook,
    },
    [SETTINGS_AI_TABS.TABS_IDS.TOOLS]: {
      label: msg`Tools`,
      Icon: IconTool,
    },
    [SETTINGS_AI_TABS.TABS_IDS.USAGE]: {
      label: msg`Usage`,
      Icon: IconChartBar,
    },
  },
} as const satisfies SettingsPageDefinition;
