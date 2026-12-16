import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { type InstagramHistoryImportChatJob } from 'src/logic-functions/types/instagram-history-import-chat-job.type';
import { type InstagramHistoryImportChatJobResult } from 'src/logic-functions/types/instagram-history-import-chat-job-result.type';
import { failInstagramHistoryImportJob } from 'src/logic-functions/utils/fail-instagram-history-import-job.util';
import { finishInstagramHistoryImportChat } from 'src/logic-functions/utils/finish-instagram-history-import-chat.util';
import { scheduleInstagramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-instagram-history-import-chat-job.util';
import { scheduleNextInstagramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-instagram-history-import-contacts.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

export const handleInstagramHistoryImportChatJobError = async ({
  job,
  error,
  context,
}: {
  job: InstagramHistoryImportChatJob;
  error: unknown;
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>;
}): Promise<InstagramHistoryImportChatJobResult> => {
  const { connectedAccountId, runId, chat } = job.payload;

  if (error instanceof UnipileRateLimitError) {
    console.log(
      `[instagram] history run ${runId}: conversation ${chat.id} paused for ${error.retryAfterSeconds}s: ${error.message}`,
    );

    const attempt = (job.payload.attempt ?? 0) + 1;
    const isScheduled = await scheduleInstagramHistoryImportChatJob({
      job:
        job.kind === 'CONTACTS'
          ? { kind: 'CONTACTS', payload: { ...job.payload, attempt } }
          : { kind: 'MESSAGES', payload: { ...job.payload, attempt } },
      delayMs: error.retryAfterSeconds * 1000,
    });

    return { status: isScheduled ? 'PAUSED' : 'CANCELLED' };
  }

  return failInstagramHistoryImportJob({
    error,
    context,
    logPrefix: `[instagram] history run ${runId} conversation ${chat.id}: ${job.kind} job`,
    onFinalFailure: async (importError) => {
      if (job.kind === 'CONTACTS') {
        await scheduleNextInstagramHistoryImportContacts({
          connectedAccountId,
          runId,
          afterChatId: chat.id,
        });
      }

      await finishInstagramHistoryImportChat({
        connectedAccountId,
        runId,
        chatId: chat.id,
        status: 'FAILED',
        error: importError,
      });
    },
  });
};
