import {
  type WorkflowAction,
  type WorkflowRunStepStatus,
  type WorkflowTrigger,
} from '@/workflow/types/Workflow';
import { getStepDefinitionOrThrow } from '@/workflow/utils/getStepDefinitionOrThrow';
import { WorkflowStepDetail } from '@/workflow/workflow-steps/components/WorkflowStepDetail';
import { WorkflowEditActionFormFiller } from '@/workflow/workflow-steps/workflow-actions/form-action/components/WorkflowEditActionFormFiller';

type WorkflowRunStepNodeDetailProps = {
  stepId: string;
  trigger: WorkflowTrigger | null;
  steps: Array<WorkflowAction> | null;
  stepExecutionStatus?: WorkflowRunStepStatus;
};

export const WorkflowRunStepNodeDetail = ({
  stepId,
  trigger,
  steps,
  stepExecutionStatus,
}: WorkflowRunStepNodeDetailProps) => {
  const definition = getStepDefinitionOrThrow({
    stepId,
    trigger,
    steps,
  })?.definition;

  if (definition?.type === 'FORM') {
    return (
      <WorkflowEditActionFormFiller
        key={stepId}
        action={definition}
        actionOptions={{
          readonly:
            stepExecutionStatus !== 'PENDING' &&
            stepExecutionStatus !== 'RUNNING',
        }}
      />
    );
  }

  return (
    <WorkflowStepDetail
      stepId={stepId}
      trigger={trigger}
      steps={steps}
      readonly
    />
  );
};
