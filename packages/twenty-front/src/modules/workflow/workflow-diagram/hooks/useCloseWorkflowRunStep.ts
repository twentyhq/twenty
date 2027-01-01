import { useSidePanelHistory } from '@/side-panel/hooks/useSidePanelHistory';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useIsWorkflowRunStepShownInPane } from '@/workflow/workflow-diagram/hooks/useIsWorkflowRunStepShownInPane';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';

export const useCloseWorkflowRunStep = () => {
  const isWorkflowRunStepShownInPane = useIsWorkflowRunStepShownInPane();
  const { goBackFromSidePanel } = useSidePanelHistory();
  const setWorkflowSelectedNode = useSetAtomComponentState(
    workflowSelectedNodeComponentState,
  );

  const closeWorkflowRunStep = () => {
    if (!isWorkflowRunStepShownInPane) {
      goBackFromSidePanel();

      return;
    }

    setWorkflowSelectedNode(undefined);
  };

  return { closeWorkflowRunStep };
};
