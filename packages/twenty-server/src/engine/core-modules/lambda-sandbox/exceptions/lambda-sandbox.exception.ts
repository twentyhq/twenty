import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum LambdaSandboxExceptionCode {
  EGRESS_NOT_ENFORCEABLE = 'EGRESS_NOT_ENFORCEABLE',
  HANDLER_BUILD_FAILED = 'HANDLER_BUILD_FAILED',
  PAYLOAD_TOO_LARGE = 'PAYLOAD_TOO_LARGE',
  TIMED_OUT = 'TIMED_OUT',
  INVOKE_FAILED = 'INVOKE_FAILED',
}

const getLambdaSandboxExceptionUserFriendlyMessage = (
  code: LambdaSandboxExceptionCode,
) => {
  switch (code) {
    case LambdaSandboxExceptionCode.PAYLOAD_TOO_LARGE:
      return msg`The input is too large to be processed.`;
    case LambdaSandboxExceptionCode.TIMED_OUT:
      return msg`The processing took too long.`;
    case LambdaSandboxExceptionCode.EGRESS_NOT_ENFORCEABLE:
    case LambdaSandboxExceptionCode.HANDLER_BUILD_FAILED:
    case LambdaSandboxExceptionCode.INVOKE_FAILED:
      return msg`The processing could not be completed.`;
    default:
      assertUnreachable(code);
  }
};

export class LambdaSandboxException extends CustomException<LambdaSandboxExceptionCode> {
  constructor(
    message: string,
    code: LambdaSandboxExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getLambdaSandboxExceptionUserFriendlyMessage(code),
    });
  }
}
