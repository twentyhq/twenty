import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { type WorkflowRunStepStatus } from '@/workflow/types/Workflow';
import { getWorkflowVisualizerComponentInstanceId } from '@/workflow/utils/getWorkflowVisualizerComponentInstanceId';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { getWorkflowRunStepDefaultTabId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepDefaultTabId';
import { getWorkflowRunStepTabListComponentInstanceId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepTabListComponentInstanceId';
import { type getDefaultStore } from 'jotai';

export const showWorkflowRunStepInPane = ({
  workflowRunId,
  stepId,
  stepExecutionStatus,
  store,
}: {
  workflowRunId: string;
  stepId: string;
  stepExecutionStatus: WorkflowRunStepStatus;
  store: ReturnType<typeof getDefaultStore>;
}) => {
  store.set(
    workflowSelectedNodeComponentState.atomFamily({
      instanceId: getWorkflowVisualizerComponentInstanceId({
        recordId: workflowRunId,
      }),
    }),
    stepId,
  );
  store.set(
    activeTabIdComponentState.atomFamily({
      instanceId: getWorkflowRunStepTabListComponentInstanceId({
        workflowRunId,
      }),
    }),
    getWorkflowRunStepDefaultTabId({ stepExecutionStatus }),
  );
};
