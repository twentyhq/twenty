import {
  type ConnectedAccountEmailFields,
  EmailOperation,
} from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  isDefined,
} from 'twenty-shared/utils';

import { getDraftEmailUnavailableReason } from 'src/engine/metadata-modules/connected-account/utils/get-draft-email-unavailable-reason.util';

export const filterConnectedAccountsAbleToPerformEmailOperation = <
  ConnectedAccount extends ConnectedAccountEmailFields & {
    scopes: string[] | null;
  },
>({
  connectedAccounts,
  operation,
}: {
  connectedAccounts: ConnectedAccount[];
  operation: EmailOperation;
}): ConnectedAccount[] =>
  connectedAccounts.filter((connectedAccount) =>
    operation === EmailOperation.DRAFT
      ? !isDefined(getDraftEmailUnavailableReason(connectedAccount))
      : canConnectedAccountPerformEmailOperation({
          connectedAccount,
          operation,
        }),
  );
