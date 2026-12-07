import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';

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
});
