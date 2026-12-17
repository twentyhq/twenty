import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { type TelegramHistoryImportChatJob } from 'src/logic-functions/types/telegram-history-import-chat-job.type';
import { type TelegramHistoryImportChatJobResult } from 'src/logic-functions/types/telegram-history-import-chat-job-result.type';
import { failTelegramHistoryImportJob } from 'src/logic-functions/utils/fail-telegram-history-import-job.util';
import { finishTelegramHistoryImportChat } from 'src/logic-functions/utils/finish-telegram-history-import-chat.util';
import { scheduleTelegramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-telegram-history-import-chat-job.util';
import { scheduleNextTelegramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-telegram-history-import-contacts.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

export const handleTelegramHistoryImportChatJobError = async ({
  job,
  error,
  context,
}: {
  job: TelegramHistoryImportChatJob;
  error: unknown;
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>;
}): Promise<TelegramHistoryImportChatJobResult> => {
  const { connectedAccountId, runId, chat } = job.payload;

  if (error instanceof UnipileRateLimitError) {
    console.log(
      `[telegram] history run ${runId}: conversation ${chat.id} paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    const attempt = (job.payload.attempt ?? 0) + 1;
    const isScheduled = await scheduleTelegramHistoryImportChatJob({
      job:
        job.kind === 'CONTACTS'
          ? { kind: 'CONTACTS', payload: { ...job.payload, attempt } }
          : { kind: 'MESSAGES', payload: { ...job.payload, attempt } },
      delayMs: error.retryAfterSeconds * 1000,
    });

    return { status: isScheduled ? 'PAUSED' : 'CANCELLED' };
  }

  return failTelegramHistoryImportJob({
    error,
    context,
    logPrefix: `[telegram] history run ${runId} conversation ${chat.id}: ${job.kind} job`,
    onFinalFailure: async (importError) => {
      if (job.kind === 'CONTACTS') {
        await scheduleNextTelegramHistoryImportContacts({
          connectedAccountId,
          runId,
          afterChatId: chat.id,
        });
      }

      await finishTelegramHistoryImportChat({
        connectedAccountId,
        runId,
        chatId: chat.id,
        status: 'FAILED',
        error: importError,
      });
    },
  });
};
