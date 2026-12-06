import { MessageImportDriverExceptionCode } from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { type ImapFlowError } from 'src/modules/messaging/message-import-manager/drivers/imap/types/imap-error.type';
import { parseImapAuthenticationError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/parse-imap-authentication-error.util';

const buildImapFlowError = (
  properties: Partial<ImapFlowError>,
): ImapFlowError => Object.assign(new Error('IMAP failure'), properties);

describe('parseImapAuthenticationError', () => {
  it('flags an untrusted server certificate', () => {
    expect(
      parseImapAuthenticationError(
        buildImapFlowError({ code: 'CERT_HAS_EXPIRED' }),
      ).code,
    ).toBe(MessageImportDriverExceptionCode.SERVER_CERTIFICATE_INVALID);
  });

  it.each(['ECONNRESET', 'CONNECT_TIMEOUT', 'EHOSTUNREACH'])(
    'flags a %s on connect as an unreachable server',
    (code) => {
      expect(
        parseImapAuthenticationError(buildImapFlowError({ code })).code,
      ).toBe(MessageImportDriverExceptionCode.SERVER_UNREACHABLE);
    },
  );

  it('flags rejected credentials as insufficient permissions', () => {
    expect(
      parseImapAuthenticationError(
        buildImapFlowError({ authenticationFailed: true }),
      ).code,
    ).toBe(MessageImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS);
  });
});
