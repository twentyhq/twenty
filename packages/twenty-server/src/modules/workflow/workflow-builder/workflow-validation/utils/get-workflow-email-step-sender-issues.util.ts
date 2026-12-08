import { isNonEmptyString } from '@sniptt/guards';
import { EmailOperation } from 'twenty-shared/types';
import { isDefined, isVariableReference } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type ConnectedAccountForWorkflowStepResolution } from 'src/engine/metadata-modules/connected-account/types/connected-account-for-workflow-step-resolution.type';
import { getEmailOperationUnavailableReason } from 'src/engine/metadata-modules/connected-account/utils/get-email-operation-unavailable-reason.util';
import { isWorkflowDraftEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-draft-email-action.guard';
import { isWorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-send-email-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const EMAIL_OPERATION_WORDING: Record<
  EmailOperation,
  { action: string; preposition: string }
> = {
  [EmailOperation.DRAFT]: { action: 'save drafts', preposition: 'in' },
  [EmailOperation.SEND]: { action: 'send email', preposition: 'from' },
};

const getSenderProblem = ({
  connectedAccount,
  operation,
}: {
  connectedAccount: ConnectedAccountForWorkflowStepResolution;
  operation: EmailOperation;
}): string | null => {
  if (isDefined(connectedAccount.archivedAt)) {
    return `uses the mailbox ${connectedAccount.handle}, which is disconnected: reconnect it or choose another mailbox in the step.`;
  }

  const unavailableReason = getEmailOperationUnavailableReason({
    connectedAccount,
    operation,
  });

  if (!isDefined(unavailableReason)) {
    return null;
  }

  const { action, preposition } = EMAIL_OPERATION_WORDING[operation];

  return `cannot ${action} ${preposition} ${connectedAccount.handle}. ${unavailableReason}`;
};

export const getWorkflowEmailStepSenderIssues = ({
  steps,
  connectedAccounts,
}: {
  steps: WorkflowAction[];
  connectedAccounts: ConnectedAccountForWorkflowStepResolution[];
}): WorkflowValidationIssue[] =>
  steps.flatMap((step): WorkflowValidationIssue[] => {
    if (!isWorkflowSendEmailAction(step) && !isWorkflowDraftEmailAction(step)) {
      return [];
    }

    const operation = isWorkflowDraftEmailAction(step)
      ? EmailOperation.DRAFT
      : EmailOperation.SEND;
    const senderId = step.settings?.input?.connectedAccountId;
    const stepLabel = step.name ?? step.id;

    const buildIssue = (problem: string): WorkflowValidationIssue => ({
      severity: 'error',
      code: 'EMAIL_STEP_SENDER_UNAVAILABLE',
      message: `Step "${stepLabel}" ${problem}`,
      stepId: step.id,
    });

    if (!isNonEmptyString(senderId)) {
      const hasUsableMailbox = connectedAccounts.some(
        (connectedAccount) =>
          !isDefined(getSenderProblem({ connectedAccount, operation })),
      );

      return hasUsableMailbox
        ? []
        : [
            buildIssue(
              `has no sender, and no mailbox connected to this workspace can ${EMAIL_OPERATION_WORDING[operation].action}: connect one under Settings, Apps preferences, or reauthorize a connected one, then choose it in the step.`,
            ),
          ];
    }

    if (isVariableReference(senderId)) {
      return [];
    }

    const connectedAccount = connectedAccounts.find(
      ({ id }) => id === senderId,
    );

    if (!isDefined(connectedAccount)) {
      return [];
    }

    const senderProblem = getSenderProblem({ connectedAccount, operation });

    return isDefined(senderProblem) ? [buildIssue(senderProblem)] : [];
  });
