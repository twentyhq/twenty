import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export const ReadFileToolExceptionCode = {
  FILE_CONTENT_UNREADABLE: 'FILE_CONTENT_UNREADABLE',
} as const;

const getReadFileToolExceptionUserFriendlyMessage = (
  code: keyof typeof ReadFileToolExceptionCode,
) => {
  switch (code) {
    case ReadFileToolExceptionCode.FILE_CONTENT_UNREADABLE:
      return msg`The content of this file could not be read.`;
    default:
      assertUnreachable(code);
  }
};

export class ReadFileToolException extends CustomException<
  keyof typeof ReadFileToolExceptionCode
> {
  constructor(
    message: string,
    code: keyof typeof ReadFileToolExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getReadFileToolExceptionUserFriendlyMessage(code),
    });
  }
}
