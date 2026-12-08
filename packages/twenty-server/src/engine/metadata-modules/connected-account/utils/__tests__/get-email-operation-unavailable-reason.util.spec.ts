import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';

import { GMAIL_COMPOSE_SCOPE } from 'src/engine/metadata-modules/connected-account/constants/gmail-compose-scope.constant';
import { getEmailOperationUnavailableReason } from 'src/engine/metadata-modules/connected-account/utils/get-email-operation-unavailable-reason.util';

const mailboxWithoutDraftPermission = {
  provider: ConnectedAccountProvider.GOOGLE,
  scopes: ['https://www.googleapis.com/auth/gmail.send'],
  connectionParameters: null,
};

const imapOnlyMailbox = {
  provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
  scopes: null,
  connectionParameters: {
    IMAP: { host: 'imap.example.com', port: 993, password: '' },
  },
};

describe('getEmailOperationUnavailableReason', () => {
  it('should accept a mailbox lacking draft permission for a send', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: mailboxWithoutDraftPermission,
        operation: EmailOperation.SEND,
      }),
    ).toBeNull();
  });

  it('should report an IMAP mailbox without SMTP for a send', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: imapOnlyMailbox,
        operation: EmailOperation.SEND,
      }),
    ).toBe('This connected account is not set up to send email.');
  });

  it('should return null for a Google mailbox holding the compose scope for a draft', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: {
          provider: ConnectedAccountProvider.GOOGLE,
          scopes: [GMAIL_COMPOSE_SCOPE],
          connectionParameters: null,
        },
        operation: EmailOperation.DRAFT,
      }),
    ).toBeNull();
  });

  it('should explain that a Google mailbox without the compose scope needs reauthorizing for a draft', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: {
          provider: ConnectedAccountProvider.GOOGLE,
          scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
          connectionParameters: null,
        },
        operation: EmailOperation.DRAFT,
      }),
    ).toContain('without permission to create drafts');
  });

  it('should explain that an email group cannot save drafts', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: {
          provider: ConnectedAccountProvider.EMAIL_GROUP,
          scopes: null,
          connectionParameters: null,
        },
        operation: EmailOperation.DRAFT,
      }),
    ).toBe('This kind of mailbox can send email but cannot save drafts.');
  });

  it('should explain that an SMTP-only mailbox has no IMAP connection for a draft', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: {
          provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
          scopes: null,
          connectionParameters: { SMTP: {} },
        },
        operation: EmailOperation.DRAFT,
      }),
    ).toContain('no IMAP connection');
  });

  it('should return null for an IMAP mailbox for a draft', () => {
    expect(
      getEmailOperationUnavailableReason({
        connectedAccount: {
          provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
          scopes: null,
          connectionParameters: { IMAP: {} },
        },
        operation: EmailOperation.DRAFT,
      }),
    ).toBeNull();
  });
});
