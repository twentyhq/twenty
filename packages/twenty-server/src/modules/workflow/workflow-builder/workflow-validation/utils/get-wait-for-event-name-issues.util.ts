import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { WAIT_FOR_EVENT_NAME_PATTERN } from 'src/modules/workflow/workflow-executor/workflow-actions/wait-for-event/constants/wait-for-event-name-pattern.constant';
import { type WorkflowWaitForEventAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getWaitForEventNameIssues = ({
  step,
}: {
  step: WorkflowWaitForEventAction;
}): WorkflowValidationIssue[] => {
  if (WAIT_FOR_EVENT_NAME_PATTERN.test(step.settings.input.eventName)) {
    return [];
  }

  return [
    {
      severity: 'error',
      code: 'WAIT_FOR_EVENT_INVALID_EVENT_NAME',
      message: `Step "${step.name ?? step.id}" has no valid event to wait for.`,
      stepId: step.id,
      hint: 'Set settings.input.eventName to objectName.action, where action is created, updated, deleted or upserted, such as "company.updated".',
    },
  ];
};
