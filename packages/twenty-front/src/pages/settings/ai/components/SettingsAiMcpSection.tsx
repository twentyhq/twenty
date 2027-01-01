import { SETTINGS_AI_TABS } from '@/settings/ai/constants/SettingsAiTabs';
import { SettingsCard } from '@/settings/components/SettingsCard';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconSparkles } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

export const SettingsAiMcpSection = () => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <Section.Root>
      <Section.Header
        title={t`Workspace MCP server`}
        description={t`Let AI assistants like Claude or Cursor work with your workspace`}
      />
      <SettingsCard
        Icon={<IconSparkles size={theme.icon.size.xl} />}
        title={t`Set up MCP`}
        to={getSettingsPath(
          SettingsPath.AI,
          undefined,
          undefined,
          SETTINGS_AI_TABS.TABS_IDS.MCP,
        )}
      />
    </Section.Root>
  );
};
