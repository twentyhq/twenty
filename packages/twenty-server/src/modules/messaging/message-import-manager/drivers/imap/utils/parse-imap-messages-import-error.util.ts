import { isDefined } from 'twenty-shared/utils';

import {
  MessageImportDriverException,
  MessageImportDriverExceptionCode,
} from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { IMAP_TRANSIENT_RESPONSE_CODES } from 'src/modules/messaging/message-import-manager/drivers/imap/constants/imap-transient-response-codes.constant';
import { isImapFlowError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/is-imap-flow-error.util';
import { isImapNetworkError } from 'src/modules/messaging/message-import-manager/drivers/imap/utils/is-imap-network-error.util';

export const parseImapMessagesImportError = (
  error: Error,
  messageExternalId: string,
  options?: { cause?: Error },
): MessageImportDriverException => {
  if (!error) {
    return new MessageImportDriverException(
      `Unknown IMAP message import error for message ${messageExternalId}: No error provided`,
      MessageImportDriverExceptionCode.UNKNOWN,
      { cause: options?.cause },
    );
  }

  if (isImapNetworkError(error)) {
    return new MessageImportDriverException(
      `IMAP network error: ${error.message}`,
      MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      { cause: options?.cause },
    );
  }

  const errorMessage = error.message || '';

  if (!isImapFlowError(error)) {
    return new MessageImportDriverException(
      `Unknown IMAP message import error for message ${messageExternalId}: ${errorMessage}`,
      MessageImportDriverExceptionCode.UNKNOWN,
      { cause: options?.cause || error },
    );
  }

  if (
    isDefined(error.serverResponseCode) &&
    IMAP_TRANSIENT_RESPONSE_CODES.has(error.serverResponseCode)
  ) {
    return new MessageImportDriverException(
      `IMAP transient error [${error.serverResponseCode}]: ${error.responseText ?? errorMessage}`,
      MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      { cause: options?.cause || error },
    );
  }

  if (error.responseText) {
    if (error.responseText.includes('No such message')) {
      return new MessageImportDriverException(
        `IMAP message not found: ${messageExternalId}`,
        MessageImportDriverExceptionCode.NOT_FOUND,
        { cause: options?.cause || error },
      );
    }

    if (error.responseText.includes('expunged')) {
      return new MessageImportDriverException(
        `IMAP message no longer exists (expunged): ${messageExternalId}`,
        MessageImportDriverExceptionCode.NOT_FOUND,
        { cause: options?.cause || error },
      );
    }

    if (error.responseText.includes('message size exceeds')) {
      return new MessageImportDriverException(
        `IMAP message fetch error for message ${messageExternalId}: ${error.responseText}`,
        MessageImportDriverExceptionCode.TEMPORARY_ERROR,
        { cause: options?.cause || error },
      );
    }
  }

  if (
    errorMessage.includes('Message not found') ||
    errorMessage.includes('Invalid sequence set')
  ) {
    return new MessageImportDriverException(
      `IMAP message not found: ${messageExternalId}`,
      MessageImportDriverExceptionCode.NOT_FOUND,
      { cause: options?.cause || error },
    );
  }

  if (errorMessage.includes('Failed to fetch message')) {
    return new MessageImportDriverException(
      `IMAP message fetch error for message ${messageExternalId}: ${errorMessage}`,
      MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      { cause: options?.cause || error },
    );
  }

  return new MessageImportDriverException(
    `Unknown IMAP message import error for message ${messageExternalId}: ${errorMessage}`,
    MessageImportDriverExceptionCode.UNKNOWN,
    { cause: options?.cause || error },
  );
};
