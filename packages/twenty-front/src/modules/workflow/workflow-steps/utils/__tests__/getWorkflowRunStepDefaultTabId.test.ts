import { WorkflowRunTabId } from '@/workflow/workflow-steps/types/WorkflowRunTabId';
import { getWorkflowRunStepDefaultTabId } from '@/workflow/workflow-steps/utils/getWorkflowRunStepDefaultTabId';
import { StepStatus } from 'twenty-shared/workflow';

describe('getWorkflowRunStepDefaultTabId', () => {
  it('should open the output of a step that has one', () => {
    expect(
      getWorkflowRunStepDefaultTabId({
        stepExecutionStatus: StepStatus.SUCCESS,
      }),
    ).toBe(WorkflowRunTabId.OUTPUT);
  });

  it('should open the node of a step that has no output yet', () => {
    expect(
      getWorkflowRunStepDefaultTabId({
        stepExecutionStatus: StepStatus.RUNNING,
      }),
    ).toBe(WorkflowRunTabId.NODE);
  });
});
