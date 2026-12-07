import {
  type ConnectedAccountEmailFields,
  EmailOperation,
} from 'twenty-shared/types';
import {
  assertUnreachable,
  canConnectedAccountPerformEmailOperation,
} from 'twenty-shared/utils';

import { getDraftEmailUnavailableReason } from 'src/engine/metadata-modules/connected-account/utils/get-draft-email-unavailable-reason.util';

export const getEmailOperationUnavailableReason = ({
  connectedAccount,
  operation,
}: {
  connectedAccount: ConnectedAccountEmailFields & { scopes: string[] | null };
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
