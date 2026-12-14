import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export const FileTextExtractionExceptionCode = {
  FILE_CONTENT_UNREADABLE: 'FILE_CONTENT_UNREADABLE',
} as const;

const getFileTextExtractionExceptionUserFriendlyMessage = (
  code: keyof typeof FileTextExtractionExceptionCode,
) => {
  switch (code) {
    case FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE:
      return msg`The content of this file could not be read.`;
    default:
      assertUnreachable(code);
  }
};

export class FileTextExtractionException extends CustomException<
  keyof typeof FileTextExtractionExceptionCode
> {
  constructor({
    message,
    code,
    userFriendlyMessage,
  }: {
    message: string;
    code: keyof typeof FileTextExtractionExceptionCode;
    userFriendlyMessage?: MessageDescriptor;
  }) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getFileTextExtractionExceptionUserFriendlyMessage(code),
    });
  }
}
