import { msg } from '@lingui/core/macro';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { getUnknownObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-unknown-object-issues.util';
import { WAIT_FOR_EVENT_NAME_PATTERN } from 'src/modules/workflow/workflow-executor/workflow-actions/wait-for-event/constants/wait-for-event-name-pattern.constant';
import { type WorkflowWaitForEventAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getWaitForEventNameIssues = ({
  step,
  objectIdByNameSingular,
}: {
  step: WorkflowWaitForEventAction;
  objectIdByNameSingular: Record<string, string>;
}): WorkflowValidationIssue[] => {
  const stepLabel = step.name ?? step.id;
  const { eventName } = step.settings.input;

  if (WAIT_FOR_EVENT_NAME_PATTERN.test(eventName)) {
    const [objectName, action] = eventName.split('.');

    return getUnknownObjectIssues({
      code: 'INVALID_SETTING_VALUE',
      objectName,
      targetedBy: `Step "${stepLabel}"`,
      stepId: step.id,
      path: 'settings.input.eventName',
      valueSuffix: `.${action}`,
      userFriendlyMessage: msg`Wait for event step "${stepLabel}" must use an existing object, but "${objectName}" does not exist`,
      objectIdByNameSingular,
    });
  }

  return [
    {
      severity: 'error',
      code: 'INVALID_SETTING_VALUE',
      message: `Step "${stepLabel}" has no valid event to wait for.`,
      userFriendlyMessage: msg`Wait for event step "${stepLabel}" must have a valid event`,
      stepId: step.id,
      path: 'settings.input.eventName',
      hint: 'Set settings.input.eventName to objectName.action, where action is created, updated, deleted or upserted, such as "company.updated".',
    },
  ];
};
