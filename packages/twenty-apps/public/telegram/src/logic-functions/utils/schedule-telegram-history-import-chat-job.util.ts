import { isDefined } from 'twenty-sdk/utils';

import { type TelegramHistoryImportChatJob } from 'src/logic-functions/types/telegram-history-import-chat-job.type';
import { enqueueTelegramImportChatContactsJob } from 'src/logic-functions/utils/enqueue-telegram-import-chat-contacts-job.util';
import { enqueueTelegramImportChatMessagesJob } from 'src/logic-functions/utils/enqueue-telegram-import-chat-messages-job.util';
import { getActiveTelegramHistoryImportState } from 'src/logic-functions/utils/get-active-telegram-history-import-state.util';
import {
  getTelegramHistoryImportChatProgress,
  saveTelegramHistoryImportChatProgress,
} from 'src/logic-functions/utils/telegram-history-import-kv.util';

// Saved before enqueuing, so a lost job is spotted and enqueued again when the state is refreshed
export const scheduleTelegramHistoryImportChatJob = async ({
  job,
  delayMs,
  recoveryCount,
}: {
  job: TelegramHistoryImportChatJob;
  delayMs?: number;
  recoveryCount?: number;
}): Promise<boolean> => {
  const { connectedAccountId, runId, chat } = job.payload;

  if (!isDefined(await getActiveTelegramHistoryImportState(job.payload))) {
    return false;
  }

  const chatProgressKey = { connectedAccountId, runId, chatId: chat.id };
  const previousProgress =
    await getTelegramHistoryImportChatProgress(chatProgressKey);

  await saveTelegramHistoryImportChatProgress({
    ...chatProgressKey,
    progress: {
      status: 'IMPORTING',
      job,
      recoveryCount: recoveryCount ?? previousProgress?.recoveryCount,
      resumeAt:
        isDefined(delayMs) && delayMs > 0
          ? new Date(Date.now() + delayMs).toISOString()
          : undefined,
    },
  });
  if (job.kind === 'CONTACTS') {
    await enqueueTelegramImportChatContactsJob({
      payload: job.payload,
      delayMs,
    });
  } else {
    await enqueueTelegramImportChatMessagesJob({
      payload: job.payload,
      delayMs,
    });
  }

  return true;
};
