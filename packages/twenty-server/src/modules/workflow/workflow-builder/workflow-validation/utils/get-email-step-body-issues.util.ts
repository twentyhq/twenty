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
      message: `Step "${step.name ?? step.id}" configuration is invalid - settings.input.body: must be a serialized email document ({"type":"doc","content":[...]}), not HTML or plain text`,
      stepId: step.id,
      path: 'settings.input.body',
    },
  ];
};
