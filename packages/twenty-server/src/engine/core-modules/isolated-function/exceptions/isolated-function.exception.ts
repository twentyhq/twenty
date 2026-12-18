import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum IsolatedFunctionExceptionCode {
  ISOLATION_NOT_ENFORCEABLE = 'ISOLATION_NOT_ENFORCEABLE',
  HANDLER_BUILD_FAILED = 'HANDLER_BUILD_FAILED',
  PAYLOAD_TOO_LARGE = 'PAYLOAD_TOO_LARGE',
  TIMED_OUT = 'TIMED_OUT',
  INVOKE_FAILED = 'INVOKE_FAILED',
}

const getIsolatedFunctionExceptionUserFriendlyMessage = (
  code: IsolatedFunctionExceptionCode,
) => {
  switch (code) {
    case IsolatedFunctionExceptionCode.PAYLOAD_TOO_LARGE:
      return msg`The input is too large to be processed.`;
    case IsolatedFunctionExceptionCode.TIMED_OUT:
      return msg`The processing took too long.`;
    case IsolatedFunctionExceptionCode.ISOLATION_NOT_ENFORCEABLE:
    case IsolatedFunctionExceptionCode.HANDLER_BUILD_FAILED:
    case IsolatedFunctionExceptionCode.INVOKE_FAILED:
      return msg`The processing could not be completed.`;
    default:
      assertUnreachable(code);
  }
};

export class IsolatedFunctionException extends CustomException<IsolatedFunctionExceptionCode> {
  constructor(
    message: string,
    code: IsolatedFunctionExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getIsolatedFunctionExceptionUserFriendlyMessage(code),
    });
  }
}
