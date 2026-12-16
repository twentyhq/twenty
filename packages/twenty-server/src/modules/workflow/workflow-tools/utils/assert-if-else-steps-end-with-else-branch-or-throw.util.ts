import { isDefined } from 'twenty-shared/utils';

import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { isWorkflowIfElseAction } from 'src/modules/workflow/workflow-executor/workflow-actions/if-else/guards/is-workflow-if-else-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const assertIfElseStepsEndWithElseBranchOrThrow = (
  steps: WorkflowAction[],
): void => {
  const ifElseStepWithoutElseBranch = steps
    .filter(isWorkflowIfElseAction)
    .find((step) => {
      const { branches } = step.settings.input;

      return (
        branches.length === 0 ||
        isDefined(branches[branches.length - 1]?.filterGroupId)
      );
    });

  if (isDefined(ifElseStepWithoutElseBranch)) {
    throw new WorkflowVersionStepException(
      `If/Else step "${ifElseStepWithoutElseBranch.name}" must end with an else branch: add a last branch without filterGroupId, taken when no condition matches.`,
      WorkflowVersionStepExceptionCode.INVALID_REQUEST,
    );
  }
};
