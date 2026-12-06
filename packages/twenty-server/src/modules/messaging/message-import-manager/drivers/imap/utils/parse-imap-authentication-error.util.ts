import { isDefined } from 'twenty-shared/utils';

import { isMailServerCertificateError } from 'src/engine/core-modules/imap-smtp-caldav-connection/utils/is-mail-server-certificate-error.util';
import {
  MessageImportDriverException,
  MessageImportDriverExceptionCode,
} from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { IMAP_TRANSIENT_RESPONSE_CODES } from 'src/modules/messaging/message-import-manager/drivers/imap/constants/imap-transient-response-codes.constant';
import { type ImapFlowError } from 'src/modules/messaging/message-import-manager/drivers/imap/types/imap-error.type';
import { isImapNetworkError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/is-imap-network-error.util';

export const parseImapAuthenticationError = (
  error: ImapFlowError,
): MessageImportDriverException => {
  if (isMailServerCertificateError(error)) {
    return new MessageImportDriverException(
      `IMAP server certificate could not be verified: ${error.message}`,
      MessageImportDriverExceptionCode.SERVER_CERTIFICATE_INVALID,
      { cause: error },
    );
  }

  if (isImapNetworkError(error)) {
    return new MessageImportDriverException(
      `IMAP network error: ${error.message}`,
      MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      { cause: error },
    );
  }

  if (
    isDefined(error.serverResponseCode) &&
    IMAP_TRANSIENT_RESPONSE_CODES.has(error.serverResponseCode)
  ) {
    return new MessageImportDriverException(
      `IMAP transient error [${error.serverResponseCode}]: ${error.responseText ?? error.message}`,
      MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      { cause: error },
    );
  }

  if (error.authenticationFailed === true) {
    return new MessageImportDriverException(
      `IMAP authentication error: ${error.message}`,
      MessageImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
      { cause: error },
    );
  }

  return new MessageImportDriverException(
    `Unknown IMAP authentication error: ${error.message}`,
    MessageImportDriverExceptionCode.UNKNOWN,
    { cause: error },
  );
};
