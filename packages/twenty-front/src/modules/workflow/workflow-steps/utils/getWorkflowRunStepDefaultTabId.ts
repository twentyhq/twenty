import { getIsOutputTabDisabled } from '@/side-panel/pages/workflow/step/view-run/utils/getIsOutputTabDisabled';
import { type WorkflowRunStepStatus } from '@/workflow/types/Workflow';
import { WorkflowRunTabId } from '@/workflow/workflow-steps/types/WorkflowRunTabId';

export const getWorkflowRunStepDefaultTabId = ({
  stepExecutionStatus,
}: {
  stepExecutionStatus: WorkflowRunStepStatus;
}) =>
  getIsOutputTabDisabled({ stepExecutionStatus })
    ? WorkflowRunTabId.NODE
    : WorkflowRunTabId.OUTPUT;
