import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';

import { filterConnectedAccountsAbleToPerformEmailOperation } from 'src/engine/metadata-modules/connected-account/utils/filter-connected-accounts-able-to-perform-email-operation.util';

const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose';

const oldestMailboxWithoutDraftPermission = {
  id: 'oldest',
  provider: ConnectedAccountProvider.GOOGLE,
  scopes: ['https://www.googleapis.com/auth/gmail.send'],
  connectionParameters: null,
};
const newerMailboxWithDraftPermission = {
  id: 'newer',
  provider: ConnectedAccountProvider.GOOGLE,
  scopes: [GMAIL_COMPOSE_SCOPE],
  connectionParameters: null,
};
const emailGroup = {
  id: 'group',
  provider: ConnectedAccountProvider.EMAIL_GROUP,
  scopes: null,
  connectionParameters: null,
};

const connectedAccounts = [
  oldestMailboxWithoutDraftPermission,
  newerMailboxWithDraftPermission,
  emailGroup,
];

describe('filterConnectedAccountsAbleToPerformEmailOperation', () => {
  it('should keep only the mailboxes holding the draft permission for a draft', () => {
    expect(
      filterConnectedAccountsAbleToPerformEmailOperation({
        connectedAccounts,
        operation: EmailOperation.DRAFT,
      }),
    ).toEqual([newerMailboxWithDraftPermission]);
  });

  it('should keep every sending mailbox for a send, in the order given', () => {
    expect(
      filterConnectedAccountsAbleToPerformEmailOperation({
        connectedAccounts,
        operation: EmailOperation.SEND,
      }),
    ).toEqual(connectedAccounts);
  });
});
