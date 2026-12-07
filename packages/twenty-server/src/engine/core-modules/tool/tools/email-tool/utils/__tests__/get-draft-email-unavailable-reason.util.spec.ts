import { ConnectedAccountProvider } from 'twenty-shared/types';

import { getDraftEmailUnavailableReason } from 'src/engine/core-modules/tool/tools/email-tool/utils/get-draft-email-unavailable-reason.util';

const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose';

describe('getDraftEmailUnavailableReason', () => {
  it('should return null for a Google mailbox holding the compose scope', () => {
    expect(
      getDraftEmailUnavailableReason({
        provider: ConnectedAccountProvider.GOOGLE,
        scopes: [GMAIL_COMPOSE_SCOPE],
        connectionParameters: null,
      }),
    ).toBeNull();
  });

  it('should explain that a Google mailbox without the compose scope needs reauthorizing', () => {
    expect(
      getDraftEmailUnavailableReason({
        provider: ConnectedAccountProvider.GOOGLE,
        scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
        connectionParameters: null,
      }),
    ).toContain('without permission to create drafts');
  });

  it('should treat missing scopes as missing permission', () => {
    expect(
      getDraftEmailUnavailableReason({
        provider: ConnectedAccountProvider.MICROSOFT,
        scopes: null,
        connectionParameters: null,
      }),
    ).toContain('without permission to create drafts');
  });

  it('should explain that an email group cannot save drafts', () => {
    expect(
      getDraftEmailUnavailableReason({
        provider: ConnectedAccountProvider.EMAIL_GROUP,
        scopes: null,
        connectionParameters: null,
      }),
    ).toBe('This kind of mailbox can send email but cannot save drafts.');
  });

  it('should explain that an SMTP-only mailbox has no IMAP connection', () => {
    expect(
      getDraftEmailUnavailableReason({
        provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
        scopes: null,
        connectionParameters: { SMTP: {} },
      } as Parameters<typeof getDraftEmailUnavailableReason>[0]),
    ).toContain('no IMAP connection');
  });

  it('should return null for an IMAP mailbox', () => {
    expect(
      getDraftEmailUnavailableReason({
        provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
        scopes: null,
        connectionParameters: { IMAP: {} },
      } as Parameters<typeof getDraftEmailUnavailableReason>[0]),
    ).toBeNull();
  });
});
