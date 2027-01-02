import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconVersions } from 'twenty-ui/icon';

import { useOpenCoreWorkflowSidePanelPage } from '@/object-core/workflows/hooks/useOpenCoreWorkflowSidePanelPage';

export const useOpenCoreWorkflowVersionsSidePanel = () => {
  const { t } = useLingui();
  const { openCoreWorkflowSidePanelPage } = useOpenCoreWorkflowSidePanelPage();

  const openCoreWorkflowVersionsSidePanel = (workflowId: string) =>
    openCoreWorkflowSidePanelPage({
      workflowId,
      page: SidePanelPages.WorkflowVersions,
      pageTitle: t`Workflow versions`,
      pageIcon: IconVersions,
    });

  return { openCoreWorkflowVersionsSidePanel };
};
