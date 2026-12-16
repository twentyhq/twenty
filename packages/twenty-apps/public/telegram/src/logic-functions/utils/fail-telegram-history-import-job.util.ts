import {
  type LogicFunctionExecutionContext,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getTelegramHistoryImportError } from 'src/logic-functions/utils/get-telegram-history-import-error.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export const failTelegramHistoryImportJob = async ({
  error,
  context,
  logPrefix,
  onFinalFailure,
}: {
  error: unknown;
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>;
  logPrefix: string;
  onFinalFailure: (
    importError: NonNullable<TelegramHistoryImportState['error']>,
  ) => Promise<void>;
}): Promise<never> => {
  const importError = getTelegramHistoryImportError(error);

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
