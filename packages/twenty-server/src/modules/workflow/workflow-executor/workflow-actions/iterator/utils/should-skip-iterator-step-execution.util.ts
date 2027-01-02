import { StepStatus, type WorkflowRunStepInfos } from 'twenty-shared/workflow';

import { getEffectiveParentStatus } from 'src/modules/workflow/workflow-executor/utils/get-effective-parent-status.util';
import { getIteratorParentSteps } from 'src/modules/workflow/workflow-executor/workflow-actions/iterator/utils/get-iterator-parent-steps.util';
import {
  type WorkflowAction,
  type WorkflowIteratorAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const shouldSkipIteratorStepExecution = ({
  step,
  steps,
  stepInfos,
}: {
  step: WorkflowIteratorAction;
  steps: WorkflowAction[];
  stepInfos: WorkflowRunStepInfos;
}) => {
  const { hasBeenStarted, parentSteps } = getIteratorParentSteps({
    step,
    steps,
    stepInfos,
  });

  if (hasBeenStarted || parentSteps.length === 0) {
    return false;
  }

  return parentSteps.every((parentStep) => {
    const status = getEffectiveParentStatus({
      parentStep,
      childStepId: step.id,
      stepInfos,
    });

    return (
      status === StepStatus.SKIPPED ||
      status === StepStatus.STOPPED ||
      status === StepStatus.FAILED_SAFELY
    );
  });
};
