import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconAdjustments } from 'twenty-ui/icon';

import { useOpenCoreWorkflowSidePanelPage } from '@/object-core/workflows/hooks/useOpenCoreWorkflowSidePanelPage';

export const useOpenCoreWorkflowSettingsSidePanel = () => {
  const { t } = useLingui();
  const { openCoreWorkflowSidePanelPage } = useOpenCoreWorkflowSidePanelPage();

  const openCoreWorkflowSettingsSidePanel = (workflowId: string) =>
    openCoreWorkflowSidePanelPage({
      workflowId,
      page: SidePanelPages.WorkflowSettings,
      pageTitle: t`Workflow settings`,
      pageIcon: IconAdjustments,
    });

  return { openCoreWorkflowSettingsSidePanel };
};
