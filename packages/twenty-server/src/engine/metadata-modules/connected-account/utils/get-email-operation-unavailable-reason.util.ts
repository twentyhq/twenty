import {
  type ConnectedAccountEmailFields,
  ConnectedAccountProvider,
  EmailOperation,
} from 'twenty-shared/types';
import {
  assertUnreachable,
  canConnectedAccountPerformEmailOperation,
} from 'twenty-shared/utils';

import { getMissingDraftEmailScopes } from 'src/engine/metadata-modules/connected-account/utils/get-missing-draft-email-scopes.util';

type EmailOperationCandidateAccount = ConnectedAccountEmailFields & {
  scopes: string[] | null;
};

const getDraftEmailUnavailableReason = (
  connectedAccount: EmailOperationCandidateAccount,
): string | null => {
  if (
    !canConnectedAccountPerformEmailOperation({
      connectedAccount,
      operation: EmailOperation.DRAFT,
    })
  ) {
    return connectedAccount.provider ===
      ConnectedAccountProvider.IMAP_SMTP_CALDAV
      ? 'This mailbox has no IMAP connection, which saving drafts requires.'
      : 'This kind of mailbox can send email but cannot save drafts.';
  }

  if (getMissingDraftEmailScopes(connectedAccount).length > 0) {
    return 'This mailbox was connected without permission to create drafts. Its owner has to reauthorize it, which the Draft Email step offers in the workflow editor.';
  }

  return null;
};

export const getEmailOperationUnavailableReason = ({
  connectedAccount,
  operation,
}: {
  connectedAccount: EmailOperationCandidateAccount;
  operation: EmailOperation;
}): string | null => {
  switch (operation) {
    case EmailOperation.DRAFT:
      return getDraftEmailUnavailableReason(connectedAccount);
    case EmailOperation.SEND:
      return canConnectedAccountPerformEmailOperation({
        connectedAccount,
        operation,
      })
        ? null
        : 'This connected account is not set up to send email.';
    default:
      return assertUnreachable(operation);
  }
};
