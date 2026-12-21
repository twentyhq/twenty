import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';
import { type MessengerHistoryImportChatJobResult } from 'src/logic-functions/types/messenger-history-import-chat-job-result.type';
import { failMessengerHistoryImportJob } from 'src/logic-functions/utils/fail-messenger-history-import-job.util';
import { finishMessengerHistoryImportChat } from 'src/logic-functions/utils/finish-messenger-history-import-chat.util';
import { scheduleMessengerHistoryImportChatJob } from 'src/logic-functions/utils/schedule-messenger-history-import-chat-job.util';
import { scheduleNextMessengerHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-messenger-history-import-contacts.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

export const handleMessengerHistoryImportChatJobError = async ({
  job,
  error,
  context,
}: {
  job: MessengerHistoryImportChatJob;
  error: unknown;
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>;
}): Promise<MessengerHistoryImportChatJobResult> => {
  const { connectedAccountId, runId, chat } = job.payload;

  if (error instanceof UnipileRateLimitError) {
    console.log(
      `[messenger] history run ${runId}: conversation ${chat.id} paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    const attempt = (job.payload.attempt ?? 0) + 1;
    const isScheduled = await scheduleMessengerHistoryImportChatJob({
      job:
        job.kind === 'CONTACTS'
          ? { kind: 'CONTACTS', payload: { ...job.payload, attempt } }
          : { kind: 'MESSAGES', payload: { ...job.payload, attempt } },
      delayMs: error.retryAfterSeconds * 1000,
    });

    return { status: isScheduled ? 'PAUSED' : 'CANCELLED' };
  }

  return failMessengerHistoryImportJob({
    error,
    context,
    logPrefix: `[messenger] history run ${runId} conversation ${chat.id}: ${job.kind} job`,
    onFinalFailure: async (importError) => {
      if (job.kind === 'CONTACTS') {
        await scheduleNextMessengerHistoryImportContacts({
          connectedAccountId,
          runId,
          afterChatId: chat.id,
        });
      }

      await finishMessengerHistoryImportChat({
        connectedAccountId,
        runId,
        chatId: chat.id,
        status: 'FAILED',
        error: importError,
      });
    },
  });
};
