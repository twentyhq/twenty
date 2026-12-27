import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import {
  type ConnectedAccountEmailFields,
  type EmailOperation,
} from 'twenty-shared/types';
import {
  canConnectedAccountPerformEmailOperation,
  isDefined,
} from 'twenty-shared/utils';

export const filterConnectedAccountsAbleToPerformEmailOperation = <
  TConnectedAccount extends ConnectedAccountEmailFields &
    Pick<ConnectedAccount, 'archivedAt'>,
>({
  connectedAccounts,
  operation,
}: {
  connectedAccounts: TConnectedAccount[];
  operation: EmailOperation;
}): TConnectedAccount[] =>
  connectedAccounts.filter(
    (connectedAccount) =>
      !isDefined(connectedAccount.archivedAt) &&
      canConnectedAccountPerformEmailOperation({ connectedAccount, operation }),
  );
