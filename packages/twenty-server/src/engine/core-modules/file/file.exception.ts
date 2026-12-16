import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import {
  appendCommonExceptionCode,
  CustomException,
} from 'src/utils/custom-exception';

export const FileExceptionCode = appendCommonExceptionCode({
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  INVALID_FILE_FOLDER: 'INVALID_FILE_FOLDER',
  TEMPORARY_FILE_NOT_ALLOWED: 'TEMPORARY_FILE_NOT_ALLOWED',
  RANGE_NOT_SATISFIABLE: 'RANGE_NOT_SATISFIABLE',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
} as const);

const getFileExceptionUserFriendlyMessage = (
  code: keyof typeof FileExceptionCode,
) => {
  switch (code) {
    case FileExceptionCode.UNAUTHENTICATED:
      return msg`Authentication is required.`;
    case FileExceptionCode.FILE_NOT_FOUND:
      return msg`File not found.`;
    case FileExceptionCode.INVALID_FILE_FOLDER:
      return msg`Invalid file folder.`;
    case FileExceptionCode.TEMPORARY_FILE_NOT_ALLOWED:
      return msg`Temporary file cannot be downloaded.`;
    case FileExceptionCode.RANGE_NOT_SATISFIABLE:
      return msg`Requested file range cannot be served.`;
    case FileExceptionCode.TOO_MANY_REQUESTS:
      return msg`Too many files are being opened. Please try again in a minute.`;
    case FileExceptionCode.FILE_TOO_LARGE:
      return msg`File is too large.`;
    case FileExceptionCode.INTERNAL_SERVER_ERROR:
      return STANDARD_ERROR_MESSAGE;
    default:
      assertUnreachable(code);
  }
};

export class FileException extends CustomException<
  keyof typeof FileExceptionCode
> {
  fileSizeInBytes?: number;

  constructor(
    message: string,
    code: keyof typeof FileExceptionCode,
    {
      userFriendlyMessage,
      fileSizeInBytes,
    }: {
      userFriendlyMessage?: MessageDescriptor;
      fileSizeInBytes?: number;
    } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ?? getFileExceptionUserFriendlyMessage(code),
    });
    this.fileSizeInBytes = fileSizeInBytes;
  }
}
