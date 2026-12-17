import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum FileTextExtractionExceptionCode {
  UNSUPPORTED_FILE_TYPE = 'UNSUPPORTED_FILE_TYPE',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  FILE_DOWNLOAD_FAILED = 'FILE_DOWNLOAD_FAILED',
  FILE_HAS_NO_TEXT = 'FILE_HAS_NO_TEXT',
  FILE_CONTENT_UNREADABLE = 'FILE_CONTENT_UNREADABLE',
  OFFSET_OUT_OF_RANGE = 'OFFSET_OUT_OF_RANGE',
  SHEET_NOT_FOUND = 'SHEET_NOT_FOUND',
  RATE_LIMITED = 'RATE_LIMITED',
  TIMED_OUT = 'TIMED_OUT',
  EXTRACTION_UNAVAILABLE = 'EXTRACTION_UNAVAILABLE',
  EXTRACTION_FAILED = 'EXTRACTION_FAILED',
}

const getFileTextExtractionExceptionUserFriendlyMessage = (
  code: FileTextExtractionExceptionCode,
) => {
  switch (code) {
    case FileTextExtractionExceptionCode.UNSUPPORTED_FILE_TYPE:
      return msg`This type of file cannot be read as text.`;
    case FileTextExtractionExceptionCode.FILE_NOT_FOUND:
      return msg`File not found.`;
    case FileTextExtractionExceptionCode.FILE_TOO_LARGE:
      return msg`This file is too large to be read as text.`;
    case FileTextExtractionExceptionCode.FILE_HAS_NO_TEXT:
      return msg`This file holds no text.`;
    case FileTextExtractionExceptionCode.OFFSET_OUT_OF_RANGE:
      return msg`The requested part is past the end of the file.`;
    case FileTextExtractionExceptionCode.SHEET_NOT_FOUND:
      return msg`The requested sheet does not exist in this workbook.`;
    case FileTextExtractionExceptionCode.RATE_LIMITED:
      return msg`Too many files are being read. Please try again later.`;
    case FileTextExtractionExceptionCode.EXTRACTION_UNAVAILABLE:
      return msg`Files cannot be read as text on this server.`;
    case FileTextExtractionExceptionCode.FILE_DOWNLOAD_FAILED:
    case FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE:
    case FileTextExtractionExceptionCode.TIMED_OUT:
    case FileTextExtractionExceptionCode.EXTRACTION_FAILED:
      return msg`The content of this file could not be read.`;
    default:
      assertUnreachable(code);
  }
};

export class FileTextExtractionException extends CustomException<FileTextExtractionExceptionCode> {
  constructor(
    message: string,
    code: FileTextExtractionExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getFileTextExtractionExceptionUserFriendlyMessage(code),
    });
  }
}
