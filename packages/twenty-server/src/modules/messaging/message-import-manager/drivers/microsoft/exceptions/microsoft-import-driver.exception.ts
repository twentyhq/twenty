import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { CustomException } from 'src/utils/custom-exception';

export class MicrosoftImportDriverException extends CustomException<string> {
  statusCode: number;
  retryAfter?: string;
  constructor(
    message: string,
    code: string,
    statusCode: number,
    {
      userFriendlyMessage,
      retryAfter,
    }: { userFriendlyMessage?: MessageDescriptor; retryAfter?: string } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ?? msg`An error occurred during messages import`,
    });
    this.statusCode = statusCode;
    this.retryAfter = retryAfter;
  }
}
