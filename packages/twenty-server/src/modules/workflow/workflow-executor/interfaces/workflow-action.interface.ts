import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { type WorkflowAction as WorkflowStep } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export interface WorkflowAction<TStep extends WorkflowStep = WorkflowStep> {
  execute(
    workflowActionInput: WorkflowActionInput<TStep>,
  ): Promise<WorkflowActionOutput>;
}
