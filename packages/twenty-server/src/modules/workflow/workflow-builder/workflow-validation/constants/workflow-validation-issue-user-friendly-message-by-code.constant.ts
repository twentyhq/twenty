import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type WorkflowValidationIssueCode } from 'twenty-shared/workflow';

// twenty-shared has no message catalog, so the issues it reports get their user text here
export const WORKFLOW_VALIDATION_ISSUE_USER_FRIENDLY_MESSAGE_BY_CODE: Partial<
  Record<WorkflowValidationIssueCode, MessageDescriptor>
> = {
  MISSING_TRIGGER: msg`Workflow version does not contain trigger`,
  MISSING_TRIGGER_TYPE: msg`No trigger type provided`,
  NO_STEPS: msg`No steps provided in workflow version`,
};
