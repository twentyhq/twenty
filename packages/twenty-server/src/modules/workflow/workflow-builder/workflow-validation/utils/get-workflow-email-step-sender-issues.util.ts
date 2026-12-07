import { isNonEmptyString } from '@sniptt/guards';
import { EmailOperation } from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  isDefined,
} from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { getDraftEmailUnavailableReason } from 'src/engine/metadata-modules/connected-account/utils/get-draft-email-unavailable-reason.util';
import { type WorkflowEmailStepSenderAccount } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-email-step-sender-account.type';
import { isWorkflowDraftEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-draft-email-action.guard';
import { isWorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-send-email-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const VARIABLE_OPENING_TAG = '{{';

const getSenderProblem = ({
  connectedAccount,
  operation,
}: {
  connectedAccount: WorkflowEmailStepSenderAccount;
  operation: EmailOperation;
}): string | null => {
  if (isDefined(connectedAccount.archivedAt)) {
    return `uses the mailbox ${connectedAccount.handle}, which is disconnected: reconnect it or choose another mailbox in the step.`;
  }

  if (operation === EmailOperation.DRAFT) {
    const draftEmailUnavailableReason =
      getDraftEmailUnavailableReason(connectedAccount);

    return isDefined(draftEmailUnavailableReason)
      ? `cannot save drafts in ${connectedAccount.handle}. ${draftEmailUnavailableReason}`
      : null;
  }

  return canConnectedAccountPerformEmailOperation({
    connectedAccount,
    operation,
  })
    ? null
    : `cannot send email from ${connectedAccount.handle}: this connected account is not set up to send email.`;
};

export const getWorkflowEmailStepSenderIssues = ({
  steps,
  connectedAccounts,
}: {
  steps: WorkflowAction[];
  connectedAccounts: WorkflowEmailStepSenderAccount[];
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
              `has no sender, and no mailbox connected to this workspace can ${operation === EmailOperation.DRAFT ? 'save drafts' : 'send email'}: connect one under Settings, Apps preferences, or reauthorize a connected one, then choose it in the step.`,
            ),
          ];
    }

    if (senderId.includes(VARIABLE_OPENING_TAG)) {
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
