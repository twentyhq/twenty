import { MessageImportDriverExceptionCode } from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { type ImapFlowError } from 'src/modules/messaging/message-import-manager/drivers/imap/types/imap-error.type';
import { parseImapMessagesImportError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/parse-imap-messages-import-error.util';

const buildImapFlowError = (
  properties: Partial<ImapFlowError>,
): ImapFlowError => Object.assign(new Error('IMAP failure'), properties);

describe('parseImapMessagesImportError', () => {
  it.each(['UNAVAILABLE', 'INUSE', 'SERVERBUG'])(
    'treats the %s response code as temporary',
    (serverResponseCode) => {
      expect(
        parseImapMessagesImportError(
          buildImapFlowError({
            serverResponseCode,
            responseText: 'Server busy, try again later',
          }),
          'message-external-id',
        ).code,
      ).toBe(MessageImportDriverExceptionCode.TEMPORARY_ERROR);
    },
  );

  it('still maps a missing message to not found', () => {
    expect(
      parseImapMessagesImportError(
        buildImapFlowError({ responseText: 'No such message' }),
        'message-external-id',
      ).code,
    ).toBe(MessageImportDriverExceptionCode.NOT_FOUND);
  });
});
