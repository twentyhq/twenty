import { useStore } from 'jotai';
import { type SidePanelPages } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';
import { sidePanelWorkflowIdComponentState } from '@/side-panel/pages/workflow/states/sidePanelWorkflowIdComponentState';

export const useOpenCoreWorkflowSidePanelPage = () => {
  const store = useStore();
  const { navigateSidePanel } = useNavigateSidePanel();

  const openCoreWorkflowSidePanelPage = ({
    workflowId,
    page,
    pageTitle,
    pageIcon,
  }: {
    workflowId: string;
    page:
      | SidePanelPages.ShareWorkflow
      | SidePanelPages.WorkflowSettings
      | SidePanelPages.WorkflowVersions;
    pageTitle: string;
    pageIcon: IconComponent;
  }) => {
    const pageId = v4();

    store.set(
      sidePanelWorkflowIdComponentState.atomFamily({ instanceId: pageId }),
      workflowId,
    );

    navigateSidePanel({ page, pageTitle, pageIcon, pageId });
  };

  return { openCoreWorkflowSidePanelPage };
};
