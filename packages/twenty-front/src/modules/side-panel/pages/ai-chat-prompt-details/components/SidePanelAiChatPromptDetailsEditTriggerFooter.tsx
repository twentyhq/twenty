import { useLingui } from '@lingui/react/macro';
import { useNavigate } from 'react-router-dom';
import { PermissionFlagType } from 'twenty-shared/constants';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconArrowUpRight } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { CORE_AGENT_SHOW_PAGE_TABS } from '@/object-core/agents/constants/CoreAgentShowPageTabs';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type SidePanelAiChatPromptDetailsEditTriggerFooterProps = {
  agentId: string;
  agentApplicationId: string | null | undefined;
};

export const SidePanelAiChatPromptDetailsEditTriggerFooter = ({
  agentId,
  agentApplicationId,
}: SidePanelAiChatPromptDetailsEditTriggerFooterProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const canManageAgents = useHasPermissionFlag(PermissionFlagType.AI_SETTINGS);
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  // the agent page only shows triggers behind the inbox flag, and only lets custom agents edit them
  if (
    !canManageAgents ||
    !isAiChatInboxEnabled ||
    !getIsMetadataItemCustom({ applicationId: agentApplicationId })
  ) {
    return null;
  }

  const handleEditTrigger = () => {
    closeSidePanelMenu();
    navigate({
      pathname: getAppPath(AppPath.AgentShowPage, { agentId }),
      hash: `#${CORE_AGENT_SHOW_PAGE_TABS.TAB_IDS.SETTINGS}`,
    });
  };

  return (
    <SidePanelFooter
      actions={[
        <Button
          key="edit-trigger"
          size="sm"
          variant="outline"
          startIcon={<IconArrowUpRight />}
          onClick={handleEditTrigger}
        >{t`Edit trigger`}</Button>,
      ]}
    />
  );
};
