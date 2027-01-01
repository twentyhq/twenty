import { useSidePanelWorkflowNavigation } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowNavigation';
import { type WorkflowRunStepStatus } from '@/workflow/types/Workflow';
import { useIsWorkflowRunStepShownInPane } from '@/workflow/workflow-diagram/hooks/useIsWorkflowRunStepShownInPane';
import { showWorkflowRunStepInPane } from '@/workflow/workflow-diagram/utils/showWorkflowRunStepInPane';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type IconComponent } from 'twenty-ui/icon';

export const useOpenWorkflowRunStep = () => {
  const store = useStore();
  const isWorkflowRunStepShownInPane = useIsWorkflowRunStepShownInPane();
  const { openWorkflowRunViewStepInSidePanel } =
    useSidePanelWorkflowNavigation();

  const openWorkflowRunStep = useCallback(
    ({
      workflowId,
      workflowRunId,
      title,
      icon,
      workflowSelectedNode,
      stepExecutionStatus,
    }: {
      workflowId: string;
      workflowRunId: string;
      title: string;
      icon: IconComponent;
      workflowSelectedNode: string;
      stepExecutionStatus: WorkflowRunStepStatus;
    }) => {
      if (!isWorkflowRunStepShownInPane) {
        openWorkflowRunViewStepInSidePanel({
          workflowId,
          workflowRunId,
          title,
          icon,
          workflowSelectedNode,
          stepExecutionStatus,
        });

        return;
      }

      showWorkflowRunStepInPane({
        workflowRunId,
        stepId: workflowSelectedNode,
        stepExecutionStatus,
        store,
      });
    },
    [isWorkflowRunStepShownInPane, openWorkflowRunViewStepInSidePanel, store],
  );

  return { openWorkflowRunStep };
};
