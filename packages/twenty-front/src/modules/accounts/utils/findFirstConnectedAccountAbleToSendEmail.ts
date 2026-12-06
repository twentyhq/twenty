import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { filterConnectedAccountsAbleToSendEmail } from '@/accounts/utils/filterConnectedAccountsAbleToSendEmail';
import { type ConnectedAccountEmailFields } from 'twenty-shared/types';

export const findFirstConnectedAccountAbleToSendEmail = <
  TConnectedAccount extends ConnectedAccountEmailFields &
    Pick<ConnectedAccount, 'archivedAt'>,
>(
  connectedAccounts: TConnectedAccount[],
): TConnectedAccount | null =>
  filterConnectedAccountsAbleToSendEmail(connectedAccounts)[0] ?? null;
