import { filterConnectedAccountsAbleToPerformEmailOperation } from '@/accounts/utils/filterConnectedAccountsAbleToPerformEmailOperation';
import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';

const googleAccount = {
  id: 'google',
  provider: ConnectedAccountProvider.GOOGLE,
  archivedAt: null,
};
const sharedInbox = {
  id: 'shared-inbox',
  provider: ConnectedAccountProvider.EMAIL_GROUP,
  archivedAt: null,
};

describe('filterConnectedAccountsAbleToPerformEmailOperation', () => {
  it('offers a shared inbox for sending but not for drafting', () => {
    const connectedAccounts = [googleAccount, sharedInbox];

    expect(
      filterConnectedAccountsAbleToPerformEmailOperation({
        connectedAccounts,
        operation: EmailOperation.SEND,
      }),
    ).toEqual([googleAccount, sharedInbox]);
    expect(
      filterConnectedAccountsAbleToPerformEmailOperation({
        connectedAccounts,
        operation: EmailOperation.DRAFT,
      }),
    ).toEqual([googleAccount]);
  });
});
