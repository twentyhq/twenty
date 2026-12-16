import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { type SettingsAiOverviewProps } from '~/pages/settings/ai/types/SettingsAiOverviewProps';
import { useLingui } from '@lingui/react/macro';

export const SettingsAiOverview = ({
  avatarSection,
  behaviorSection,
  summarySection,
  secondaryBar,
  mcpSection,
  workspaceInstructionsSection,
  systemPromptSection,
}: SettingsAiOverviewProps) => {
  const { t } = useLingui();
  const pageLabel = t(SETTINGS_AI_PAGE.label);

  return (
    <SettingsPageLayout
      title={pageLabel}
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        { children: pageLabel },
      ]}
      secondaryBar={secondaryBar}
    >
      <SettingsPageContainer>
        {avatarSection}
        {behaviorSection}
        {summarySection}
        {mcpSection}
        {workspaceInstructionsSection}
        {systemPromptSection}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
