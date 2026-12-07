import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';
import { canConnectedAccountPerformEmailOperation } from 'twenty-shared/utils';

import { getMissingDraftEmailScopes } from 'src/engine/core-modules/tool/tools/email-tool/utils/get-missing-draft-email-scopes.util';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const getDraftEmailUnavailableReason = (
  connectedAccount: Pick<
    ConnectedAccountEntity,
    'provider' | 'scopes' | 'connectionParameters'
  >,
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
