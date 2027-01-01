import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconShare } from 'twenty-ui/icon';

import { useOpenCoreWorkflowSidePanelPage } from '@/object-core/workflows/hooks/useOpenCoreWorkflowSidePanelPage';

export const useOpenShareWorkflowSidePanel = () => {
  const { t } = useLingui();
  const { openCoreWorkflowSidePanelPage } = useOpenCoreWorkflowSidePanelPage();

  const openShareWorkflowSidePanel = (workflowId: string) =>
    openCoreWorkflowSidePanelPage({
      workflowId,
      page: SidePanelPages.ShareWorkflow,
      pageTitle: t`Share`,
      pageIcon: IconShare,
    });

  return { openShareWorkflowSidePanel };
};
