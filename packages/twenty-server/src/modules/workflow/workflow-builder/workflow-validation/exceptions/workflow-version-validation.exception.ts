import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { CustomException } from 'src/utils/custom-exception';

export enum WorkflowVersionValidationExceptionCode {
  MALFORMED_WORKFLOW_VERSION = 'MALFORMED_WORKFLOW_VERSION',
  NON_ACTIVABLE_WORKFLOW_VERSION = 'NON_ACTIVABLE_WORKFLOW_VERSION',
}

// More would bury the first thing to fix; the full list stays in the logged message
const MAX_ISSUES_SHOWN_TO_USER = 3;

const describeIssuesForUser = (
  issues: WorkflowValidationIssue[],
): MessageDescriptor => {
  const reasons = issues
    .slice(0, MAX_ISSUES_SHOWN_TO_USER)
    .map(({ message, userFriendlyMessage }) => userFriendlyMessage ?? message);
  const joinedReasons = reasons.map((_, index) => `{${index}}`).join('; ');
  const remaining = issues.length - reasons.length;

  return remaining > 0
    ? {
        id: `${joinedReasons} {more}`,
        values: { ...reasons, more: msg`(+${remaining} more)` },
      }
    : { id: joinedReasons, values: { ...reasons } };
};

// Reasons are interpolated: "malformed" alone leaves someone hunting a field across every step
const getWorkflowVersionValidationExceptionUserFriendlyMessage = (
  code: WorkflowVersionValidationExceptionCode,
  issues: WorkflowValidationIssue[],
): MessageDescriptor => {
  const reasons = describeIssuesForUser(issues);

  switch (code) {
    case WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION:
      return {
        ...msg({ message: 'This workflow version cannot be saved. {reasons}' }),
        values: { reasons },
      };
    case WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION:
      return {
        ...msg({
          message:
            'This workflow version is not ready to be activated. {reasons}',
        }),
        values: { reasons },
      };
    default:
      assertUnreachable(code);
  }
};

const describeIssues = (issues: WorkflowValidationIssue[]): string =>
  issues.map((issue) => issue.message).join('; ');

export class WorkflowVersionValidationException extends CustomException<WorkflowVersionValidationExceptionCode> {
  readonly issues: WorkflowValidationIssue[];

  constructor(
    code: WorkflowVersionValidationExceptionCode,
    issues: WorkflowValidationIssue[],
  ) {
    const summary =
      code === WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION
        ? 'Workflow version is malformed'
        : 'Workflow version cannot be activated';

    super(`${summary}: ${describeIssues(issues)}`, code, {
      userFriendlyMessage:
        getWorkflowVersionValidationExceptionUserFriendlyMessage(code, issues),
    });

    this.issues = issues;
  }
}
