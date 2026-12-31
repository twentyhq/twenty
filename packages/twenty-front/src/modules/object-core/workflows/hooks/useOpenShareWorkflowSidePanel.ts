import { useStore } from 'jotai';
import { v4 } from 'uuid';

import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconShare } from 'twenty-ui/icon';

import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';
import { sidePanelWorkflowIdComponentState } from '@/side-panel/pages/workflow/states/sidePanelWorkflowIdComponentState';

export const useOpenShareWorkflowSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanel } = useNavigateSidePanel();

  const openShareWorkflowSidePanel = (workflowId: string) => {
    const pageId = v4();

    store.set(
      sidePanelWorkflowIdComponentState.atomFamily({ instanceId: pageId }),
      workflowId,
    );

    navigateSidePanel({
      page: SidePanelPages.ShareWorkflow,
      pageTitle: t`Share`,
      pageIcon: IconShare,
      pageId,
    });
  };

  return { openShareWorkflowSidePanel };
};
