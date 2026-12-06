import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import {
  type ConnectedAccountEmailFields,
  EmailOperation,
} from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  isDefined,
} from 'twenty-shared/utils';

export const filterConnectedAccountsAbleToSendEmail = <
  TConnectedAccount extends ConnectedAccountEmailFields &
    Pick<ConnectedAccount, 'archivedAt'>,
>(
  connectedAccounts: TConnectedAccount[],
): TConnectedAccount[] =>
  connectedAccounts.filter(
    (connectedAccount) =>
      !isDefined(connectedAccount.archivedAt) &&
      canConnectedAccountPerformEmailOperation({
        connectedAccount,
        operation: EmailOperation.SEND,
      }),
  );
