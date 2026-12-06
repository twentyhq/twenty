import { ConnectedAccountProvider } from 'twenty-shared/types';

import { getReplySenderConnectedAccountId } from '@/activities/emails/utils/getReplySenderConnectedAccountId';

const connectedGoogleAccount = {
  id: 'connected-google',
  provider: ConnectedAccountProvider.GOOGLE,
  archivedAt: null,
};

const disconnectedGoogleAccount = {
  id: 'disconnected-google',
  provider: ConnectedAccountProvider.GOOGLE,
  archivedAt: '2026-12-01T00:00:00.000Z',
};

describe('getReplySenderConnectedAccountId', () => {
  it('replies from the thread account when it can send', () => {
    expect(
      getReplySenderConnectedAccountId({
        threadConnectedAccountId: connectedGoogleAccount.id,
        connectedAccounts: [disconnectedGoogleAccount, connectedGoogleAccount],
      }),
    ).toBe(connectedGoogleAccount.id);
  });

  it('falls back to an account that can send when the thread account is disconnected', () => {
    expect(
      getReplySenderConnectedAccountId({
        threadConnectedAccountId: disconnectedGoogleAccount.id,
        connectedAccounts: [disconnectedGoogleAccount, connectedGoogleAccount],
      }),
    ).toBe(connectedGoogleAccount.id);
  });

  it('returns no sender when no account can send', () => {
    expect(
      getReplySenderConnectedAccountId({
        threadConnectedAccountId: disconnectedGoogleAccount.id,
        connectedAccounts: [disconnectedGoogleAccount],
      }),
    ).toBe('');
  });
});
