import { ConnectedAccountProvider } from 'twenty-shared/types';

import { filterConnectedAccountsAbleToSendEmail } from '@/accounts/utils/filterConnectedAccountsAbleToSendEmail';

describe('filterConnectedAccountsAbleToSendEmail', () => {
  it('keeps only the accounts whose provider can send, in their original order', () => {
    const googleAccount = {
      id: 'google',
      provider: ConnectedAccountProvider.GOOGLE,
      archivedAt: null,
    };
    const imapWithoutSmtpAccount = {
      id: 'imap-without-smtp',
      provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
      connectionParameters: { IMAP: { host: 'imap.example.com' } },
      archivedAt: null,
    };
    const imapWithSmtpAccount = {
      id: 'imap-with-smtp',
      provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
      connectionParameters: { SMTP: { host: 'smtp.example.com' } },
      archivedAt: null,
    };
    const sharedMailboxAccount = {
      id: 'shared-mailbox',
      provider: ConnectedAccountProvider.EMAIL_GROUP,
      archivedAt: null,
    };
    const oidcAccount = {
      id: 'oidc',
      provider: ConnectedAccountProvider.OIDC,
      archivedAt: null,
    };

    expect(
      filterConnectedAccountsAbleToSendEmail([
        oidcAccount,
        googleAccount,
        imapWithoutSmtpAccount,
        sharedMailboxAccount,
        imapWithSmtpAccount,
      ]),
    ).toEqual([googleAccount, sharedMailboxAccount, imapWithSmtpAccount]);
  });

  it('drops disconnected accounts', () => {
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

    expect(
      filterConnectedAccountsAbleToSendEmail([
        disconnectedGoogleAccount,
        connectedGoogleAccount,
      ]),
    ).toEqual([connectedGoogleAccount]);
  });

  it('returns an empty list when no account can send', () => {
    expect(
      filterConnectedAccountsAbleToSendEmail([
        {
          id: 'oidc',
          provider: ConnectedAccountProvider.OIDC,
          archivedAt: null,
        },
      ]),
    ).toEqual([]);
  });
});
