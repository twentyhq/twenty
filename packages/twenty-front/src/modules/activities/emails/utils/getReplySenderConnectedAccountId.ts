import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { filterConnectedAccountsAbleToSendEmail } from '@/accounts/utils/filterConnectedAccountsAbleToSendEmail';
import { type ConnectedAccountEmailFields } from 'twenty-shared/types';

export const getReplySenderConnectedAccountId = ({
  threadConnectedAccountId,
  connectedAccounts,
}: {
  threadConnectedAccountId: string;
  connectedAccounts: (ConnectedAccountEmailFields &
    Pick<ConnectedAccount, 'id' | 'archivedAt'>)[];
}): string => {
  const sendableAccounts =
    filterConnectedAccountsAbleToSendEmail(connectedAccounts);

  if (
    sendableAccounts.some((account) => account.id === threadConnectedAccountId)
  ) {
    return threadConnectedAccountId;
  }

  return sendableAccounts[0]?.id ?? '';
};
