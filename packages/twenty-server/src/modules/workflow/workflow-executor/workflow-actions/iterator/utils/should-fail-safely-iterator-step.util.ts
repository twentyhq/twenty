import { isDefined } from 'twenty-shared/utils';
import { StepStatus, type WorkflowRunStepInfos } from 'twenty-shared/workflow';

import { TERMINAL_STEP_STATUSES } from 'src/modules/workflow/workflow-executor/constants/terminal-step-statuses.constant';
import { getEffectiveParentStatus } from 'src/modules/workflow/workflow-executor/utils/get-effective-parent-status.util';
import { getIteratorParentSteps } from 'src/modules/workflow/workflow-executor/workflow-actions/iterator/utils/get-iterator-parent-steps.util';
import {
  type WorkflowAction,
  type WorkflowIteratorAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const shouldFailSafelyIteratorStep = ({
  step,
  steps,
  stepInfos,
}: {
  step: WorkflowIteratorAction;
  steps: WorkflowAction[];
  stepInfos: WorkflowRunStepInfos;
}): boolean => {
  // Failing it again would hand the failure back to its loop, which returns to it forever
  if (stepInfos[step.id]?.status === StepStatus.FAILED_SAFELY) {
    return false;
  }

  const { parentSteps, shouldContinueAfterLoopFailure } =
    getIteratorParentSteps({ step, steps, stepInfos });

  if (shouldContinueAfterLoopFailure) {
    return false;
  }

  const parentStatuses = parentSteps.map((parentStep) =>
    getEffectiveParentStatus({ parentStep, childStepId: step.id, stepInfos }),
  );

  return (
    parentStatuses.includes(StepStatus.FAILED_SAFELY) &&
    parentStatuses.every(
      (status) => isDefined(status) && TERMINAL_STEP_STATUSES.includes(status),
    )
  );
};
