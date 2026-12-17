import {
  type LogicFunctionExecutionContext,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getMessengerHistoryImportError } from 'src/logic-functions/utils/get-messenger-history-import-error.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export const failMessengerHistoryImportJob = async ({
  error,
  context,
  logPrefix,
  onFinalFailure,
}: {
  error: unknown;
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>;
  logPrefix: string;
  onFinalFailure: (
    importError: NonNullable<MessengerHistoryImportState['error']>,
  ) => Promise<void>;
}): Promise<never> => {
  const importError = getMessengerHistoryImportError(error);

  if (
    importError.code === 'UNREACHABLE' &&
    isDefined(context) &&
    context.retryCount < context.maxRetries
  ) {
    console.log(
      `${logPrefix} failed (${importError.code}: ${importError.message}), retry ${context.retryCount + 1} of ${context.maxRetries}`,
    );

    throw new RetryableLogicFunctionError(importError.message);
  }

  console.log(
    `${logPrefix} failed for good (${importError.code}: ${importError.message})`,
  );

  await onFinalFailure(importError);

  throw error instanceof Error ? error : new Error(importError.message);
};
