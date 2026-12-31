import { useSidePanelWorkflowNavigation } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowNavigation';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { type WorkflowRunStepStatus } from '@/workflow/types/Workflow';
import { getWorkflowVisualizerComponentInstanceId } from '@/workflow/utils/getWorkflowVisualizerComponentInstanceId';
import { useIsWorkflowRunStepShownInPane } from '@/workflow/workflow-diagram/hooks/useIsWorkflowRunStepShownInPane';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { getWorkflowRunStepDefaultTabId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepDefaultTabId';
import { getWorkflowRunStepTabListComponentInstanceId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepTabListComponentInstanceId';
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

      store.set(
        workflowSelectedNodeComponentState.atomFamily({
          instanceId: getWorkflowVisualizerComponentInstanceId({
            recordId: workflowRunId,
          }),
        }),
        workflowSelectedNode,
      );
      store.set(
        activeTabIdComponentState.atomFamily({
          instanceId: getWorkflowRunStepTabListComponentInstanceId({
            workflowRunId,
          }),
        }),
        getWorkflowRunStepDefaultTabId({ stepExecutionStatus }),
      );
    },
    [isWorkflowRunStepShownInPane, openWorkflowRunViewStepInSidePanel, store],
  );

  return { openWorkflowRunStep };
};
