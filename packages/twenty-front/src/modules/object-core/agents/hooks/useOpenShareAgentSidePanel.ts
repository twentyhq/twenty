import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconShare } from 'twenty-ui/icon';

import { useOpenCoreAgentSidePanelPage } from '@/object-core/agents/hooks/useOpenCoreAgentSidePanelPage';

export const useOpenShareAgentSidePanel = () => {
  const { t } = useLingui();
  const { openCoreAgentSidePanelPage } = useOpenCoreAgentSidePanelPage();

  const openShareAgentSidePanel = (agentId: string) =>
    openCoreAgentSidePanelPage({
      agentId,
      page: SidePanelPages.ShareAgent,
      pageTitle: t`Share`,
      pageIcon: IconShare,
    });

  return { openShareAgentSidePanel };
};
