import { isNonEmptyString } from '@sniptt/guards';
import { parseEmailDocument, parseJson } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import {
  type WorkflowDraftEmailAction,
  type WorkflowSendEmailAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getEmailStepBodyIssues = ({
  step,
}: {
  step: WorkflowSendEmailAction | WorkflowDraftEmailAction;
}): WorkflowValidationIssue[] => {
  const { body } = step.settings.input;

  if (
    !isNonEmptyString(body?.trim()) ||
    parseEmailDocument(parseJson<unknown>(body)).success
  ) {
    return [];
  }

  return [
    {
      severity: 'error',
      code: 'INVALID_STEP_PARAMS',
      message: `The body of step "${step.name ?? step.id}" must be a serialized email document, not HTML or plain text.`,
      stepId: step.id,
      path: 'settings.input.body',
      hint: 'Set settings.input.body to JSON.stringify of {"type":"doc","content":[...]}.',
    },
  ];
};
