import { isDefined } from 'twenty-sdk/utils';

import { type TelegramHistoryImportChatJob } from 'src/logic-functions/types/telegram-history-import-chat-job.type';
import { finishTelegramHistoryImportChat } from 'src/logic-functions/utils/finish-telegram-history-import-chat.util';
import { getTelegramHistoryImportChatJobId } from 'src/logic-functions/utils/get-telegram-history-import-job-id.util';
import { getTelegramHistoryImportChatProgress } from 'src/logic-functions/utils/telegram-history-import-kv.util';
import { scheduleNextTelegramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-telegram-history-import-contacts.util';

export const recordTelegramHistoryImportChatJobFailure = async ({
  job,
  message,
}: {
  job: TelegramHistoryImportChatJob;
  message: string;
}): Promise<void> => {
  const { connectedAccountId, runId, chat } = job.payload;
  const progress = await getTelegramHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId: chat.id,
  });

  // onJobFailure also runs after the handler recorded its own failure, or once a later job took the conversation over
  if (
    progress?.status !== 'IMPORTING' ||
    !isDefined(progress.job) ||
    getTelegramHistoryImportChatJobId(progress.job) !==
      getTelegramHistoryImportChatJobId(job)
  ) {
    return;
  }

  console.log(
    `[telegram] history run ${runId} conversation ${chat.id}: ${job.kind} job ended without settling it: ${message}`,
  );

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
    error: { code: 'UNKNOWN', message },
  });
};
