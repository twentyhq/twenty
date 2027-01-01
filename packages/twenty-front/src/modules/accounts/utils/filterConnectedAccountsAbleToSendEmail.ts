import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { filterConnectedAccountsAbleToPerformEmailOperation } from '@/accounts/utils/filterConnectedAccountsAbleToPerformEmailOperation';
import {
  type ConnectedAccountEmailFields,
  EmailOperation,
} from 'twenty-shared/types';

export const filterConnectedAccountsAbleToSendEmail = <
  TConnectedAccount extends ConnectedAccountEmailFields &
    Pick<ConnectedAccount, 'archivedAt'>,
>(
  connectedAccounts: TConnectedAccount[],
): TConnectedAccount[] =>
  filterConnectedAccountsAbleToPerformEmailOperation({
    connectedAccounts,
    operation: EmailOperation.SEND,
  });
