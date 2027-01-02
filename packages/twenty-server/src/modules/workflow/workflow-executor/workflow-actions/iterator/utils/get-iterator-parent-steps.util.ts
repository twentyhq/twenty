import { isDefined } from 'twenty-shared/utils';
import { StepStatus, type WorkflowRunStepInfos } from 'twenty-shared/workflow';

import { findParentSteps } from 'src/modules/workflow/workflow-executor/utils/find-parent-steps.util';
import { stepHasBeenStarted } from 'src/modules/workflow/workflow-executor/utils/step-has-been-started.util';
import { getAllStepIdsInLoop } from 'src/modules/workflow/workflow-executor/workflow-actions/iterator/utils/get-all-step-ids-in-loop.util';
import {
  type WorkflowAction,
  type WorkflowIteratorAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

// Until the iterator starts, only the steps outside its loop can lead to it
export const getIteratorParentSteps = ({
  step,
  steps,
  stepInfos,
}: {
  step: WorkflowIteratorAction;
  steps: WorkflowAction[];
  stepInfos: WorkflowRunStepInfos;
}) => {
  const hasBeenStarted = stepHasBeenStarted(step.id, stepInfos);
  const allParentSteps = findParentSteps({ step, steps });
  const initialLoopStepIds = step.settings.input.initialLoopStepIds;

  const stepIdsInLoop = isDefined(initialLoopStepIds)
    ? getAllStepIdsInLoop({
        iteratorStepId: step.id,
        initialLoopStepIds,
        steps,
      })
    : [];

  return {
    hasBeenStarted,
    parentSteps: hasBeenStarted
      ? allParentSteps
      : allParentSteps.filter(({ id }) => !stepIdsInLoop.includes(id)),
    shouldContinueAfterLoopFailure:
      hasBeenStarted &&
      step.settings.input.shouldContinueOnIterationFailure &&
      stepIdsInLoop.some(
        (loopStepId) =>
          stepInfos[loopStepId]?.status === StepStatus.FAILED_SAFELY &&
          isDefined(stepInfos[loopStepId]?.error),
      ),
  };
};
