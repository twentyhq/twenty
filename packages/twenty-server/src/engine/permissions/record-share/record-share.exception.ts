/* @license Enterprise */

import { type MessageDescriptor } from '@lingui/core';

import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { CustomException } from 'src/utils/custom-exception';

export enum RecordShareExceptionCode {
  INVALID_SHARE_WITH = 'INVALID_SHARE_WITH',
  SHARING_NOT_ENTITLED = 'SHARING_NOT_ENTITLED',
  TRANSACTION_SCOPE_WORKSPACE_MISMATCH = 'TRANSACTION_SCOPE_WORKSPACE_MISMATCH',
}

export class RecordShareException extends CustomException<RecordShareExceptionCode> {
  constructor(
    message: string,
    code: RecordShareExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage: userFriendlyMessage ?? STANDARD_ERROR_MESSAGE,
    });
  }
}
