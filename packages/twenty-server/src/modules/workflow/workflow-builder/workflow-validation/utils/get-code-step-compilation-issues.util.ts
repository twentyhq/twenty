import { isNonEmptyString } from '@sniptt/guards';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type WorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

// Only the build's verdict on the source is an issue: when the build itself cannot run, the step's run reports it
export const getCodeStepCompilationIssues = async ({
  step,
  transpile,
}: {
  step: Pick<WorkflowCodeAction, 'id' | 'name' | 'settings'>;
  transpile: (code: string) => Promise<unknown>;
}): Promise<WorkflowValidationIssue[]> => {
  const { code } = step.settings.input;

  if (!isNonEmptyString(code)) {
    return [];
  }

  try {
    await transpile(code);

    return [];
  } catch (error) {
    if (!(error instanceof LogicFunctionException)) {
      throw error;
    }

    if (
      error.code !==
      LogicFunctionExceptionCode.LOGIC_FUNCTION_COMPILATION_FAILED
    ) {
      return [];
    }

    return [
      {
        severity: 'error',
        code: 'CODE_STEP_COMPILATION_FAILED',
        message: `Step "${step.name ?? step.id}" has code that does not compile: ${error.message}`,
        stepId: step.id,
      },
    ];
  }
};
