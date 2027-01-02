import { isDefined } from 'twenty-shared/utils';
import { type WorkflowRunStepInfos } from 'twenty-shared/workflow';

import { TERMINAL_STEP_STATUSES } from 'src/modules/workflow/workflow-executor/constants/terminal-step-statuses.constant';
import { getEffectiveParentStatus } from 'src/modules/workflow/workflow-executor/utils/get-effective-parent-status.util';
import { shouldExecuteChildStep } from 'src/modules/workflow/workflow-executor/utils/should-execute-child-step.util';
import { getIteratorParentSteps } from 'src/modules/workflow/workflow-executor/workflow-actions/iterator/utils/get-iterator-parent-steps.util';
import {
  type WorkflowAction,
  type WorkflowIteratorAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const shouldExecuteIteratorStep = ({
  step,
  steps,
  stepInfos,
}: {
  step: WorkflowIteratorAction;
  steps: WorkflowAction[];
  stepInfos: WorkflowRunStepInfos;
}) => {
  const { parentSteps, shouldContinueAfterLoopFailure } =
    getIteratorParentSteps({ step, steps, stepInfos });

  // Every step that loops back may have failed safely, so no successful parent is required
  if (shouldContinueAfterLoopFailure) {
    return parentSteps.every((parentStep) => {
      const status = getEffectiveParentStatus({
        parentStep,
        childStepId: step.id,
        stepInfos,
      });

      return isDefined(status) && TERMINAL_STEP_STATUSES.includes(status);
    });
  }

  return shouldExecuteChildStep({
    parentSteps,
    childStepId: step.id,
    stepInfos,
  });
};
