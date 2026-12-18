import { isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type LambdaFunctionErrorCode } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-function-error-code.type';

const parseLambdaErrorPayload = (payload: string): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(payload);

    return isPlainObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

// Returns a code, never the error message: it can quote the function's input.
export const getLambdaFunctionErrorCode = ({
  functionError,
  payload,
}: {
  functionError: string | undefined;
  payload: string | undefined;
}): LambdaFunctionErrorCode => {
  if (!isDefined(functionError)) {
    return 'EMPTY_RESPONSE';
  }

  const { errorType, errorMessage } = parseLambdaErrorPayload(payload ?? '');

  if (
    errorType === 'Sandbox.Timedout' ||
    (isString(errorMessage) && errorMessage.includes('Task timed out'))
  ) {
    return 'TIMED_OUT';
  }

  if (errorType === 'Runtime.OutOfMemory') {
    return 'OUT_OF_MEMORY';
  }

  return 'FUNCTION_ERROR';
};
