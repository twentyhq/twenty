import { EmailOperation } from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  isDefined,
} from 'twenty-shared/utils';

import { getDraftEmailUnavailableReason } from 'src/engine/core-modules/tool/tools/email-tool/utils/get-draft-email-unavailable-reason.util';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const filterConnectedAccountsAbleToPerformEmailOperation = <
  ConnectedAccount extends Pick<
    ConnectedAccountEntity,
    'provider' | 'scopes' | 'connectionParameters'
  >,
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
