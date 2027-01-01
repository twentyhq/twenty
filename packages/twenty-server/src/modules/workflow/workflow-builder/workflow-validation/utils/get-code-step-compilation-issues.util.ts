import { Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type WorkflowValidationApplicationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const logger = new Logger('CodeStepCompilationCheck');

export const getCodeStepCompilationIssues = async ({
  step,
  application,
}: {
  step: Pick<WorkflowCodeAction, 'id' | 'name' | 'settings'>;
  application: Pick<WorkflowValidationApplicationContext, 'buildCode'> | null;
}): Promise<WorkflowValidationIssue[]> => {
  const { code } = step.settings.input;

  if (!isNonEmptyString(code) || !isDefined(application?.buildCode)) {
    return [];
  }

  try {
    await application.buildCode(code);

    return [];
  } catch (error) {
    if (
      !(error instanceof LogicFunctionException) ||
      error.code !==
        LogicFunctionExceptionCode.LOGIC_FUNCTION_COMPILATION_FAILED
    ) {
      logger.warn(
        `Could not build step "${step.id}" to check its code: ${error instanceof Error ? error.message : String(error)}`,
      );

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
