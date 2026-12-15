import { isNonEmptyArray, isNonEmptyString, isObject } from '@sniptt/guards';
import { type Message, transform } from 'esbuild';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const formatEsbuildMessage = ({ text, location }: Message): string =>
  location ? `line ${location.line}:${location.column}: ${text}` : text;

// The source is only compiled when the step runs, so a syntax error would otherwise first show up as a failed run
export const getCodeStepSyntaxIssues = async (
  step: Pick<WorkflowCodeAction, 'id' | 'name' | 'settings'>,
): Promise<WorkflowValidationIssue[]> => {
  const { code } = step.settings.input;

  if (!isNonEmptyString(code)) {
    return [];
  }

  try {
    await transform(code, { loader: 'ts', format: 'esm' });

    return [];
  } catch (error) {
    if (
      !isObject(error) ||
      !('errors' in error) ||
      !isNonEmptyArray(error.errors)
    ) {
      throw error;
    }

    return [
      {
        severity: 'error',
        code: 'CODE_STEP_SYNTAX_ERROR',
        message: `Step "${step.name ?? step.id}" has code that does not compile: ${(error.errors as Message[]).map(formatEsbuildMessage).join('; ')}.`,
        stepId: step.id,
      },
    ];
  }
};
