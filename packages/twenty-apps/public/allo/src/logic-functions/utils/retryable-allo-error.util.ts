import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { isTransientAlloError } from 'src/logic-functions/utils/allo-api-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const buildRetryableError = ({
  operation,
  error,
}: {
  operation: string;
  error: unknown;
}): RetryableLogicFunctionError =>
  Object.assign(
    new RetryableLogicFunctionError(
      `[allo] ${operation} failed: ${toErrorMessage(error)}`,
    ),
    { cause: error },
  );

export const rethrowAsRetryable =
  (operation: string) =>
  (error: unknown): never => {
    throw buildRetryableError({ operation, error });
  };

export const rethrowTransientAsRetryable =
  (operation: string) =>
  (error: unknown): never => {
    throw isTransientAlloError(error)
      ? buildRetryableError({ operation, error })
      : error;
  };
