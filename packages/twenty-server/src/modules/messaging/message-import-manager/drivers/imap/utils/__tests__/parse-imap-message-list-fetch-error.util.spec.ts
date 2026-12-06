import { MessageImportDriverExceptionCode } from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { type ImapFlowError } from 'src/modules/messaging/message-import-manager/drivers/imap/types/imap-error.type';
import { parseImapMessageListFetchError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/parse-imap-message-list-fetch-error.util';

const buildImapFlowError = (
  properties: Partial<ImapFlowError>,
): ImapFlowError => Object.assign(new Error('IMAP failure'), properties);

describe('parseImapMessageListFetchError', () => {
  it.each(['UNAVAILABLE', 'INUSE', 'SERVERBUG'])(
    'treats the %s response code as temporary',
    (serverResponseCode) => {
      expect(
        parseImapMessageListFetchError(
          buildImapFlowError({
            serverResponseCode,
            responseText: 'Server busy, try again later',
          }),
        ).code,
      ).toBe(MessageImportDriverExceptionCode.TEMPORARY_ERROR);
    },
  );

  it('still reports an unrecognised response code as unknown', () => {
    expect(
      parseImapMessageListFetchError(
        buildImapFlowError({ serverResponseCode: 'CANNOT' }),
      ).code,
    ).toBe(MessageImportDriverExceptionCode.UNKNOWN);
  });
});
