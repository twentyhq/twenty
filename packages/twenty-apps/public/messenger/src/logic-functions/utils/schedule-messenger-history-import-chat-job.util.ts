import { isDefined } from 'twenty-sdk/utils';

import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';
import { enqueueMessengerImportChatContactsJob } from 'src/logic-functions/utils/enqueue-messenger-import-chat-contacts-job.util';
import { enqueueMessengerImportChatMessagesJob } from 'src/logic-functions/utils/enqueue-messenger-import-chat-messages-job.util';
import { getActiveMessengerHistoryImportState } from 'src/logic-functions/utils/get-active-messenger-history-import-state.util';
import {
  getMessengerHistoryImportChatProgress,
  saveMessengerHistoryImportChatProgress,
} from 'src/logic-functions/utils/messenger-history-import-kv.util';

// Saved before enqueuing, so a lost job is spotted and enqueued again when the state is refreshed
export const scheduleMessengerHistoryImportChatJob = async ({
  job,
  delayMs,
  recoveryCount,
}: {
  job: MessengerHistoryImportChatJob;
  delayMs?: number;
  recoveryCount?: number;
}): Promise<boolean> => {
  const { connectedAccountId, runId, chat } = job.payload;

  if (!isDefined(await getActiveMessengerHistoryImportState(job.payload))) {
    return false;
  }

  const chatProgressKey = { connectedAccountId, runId, chatId: chat.id };
  const previousProgress =
    await getMessengerHistoryImportChatProgress(chatProgressKey);

  await saveMessengerHistoryImportChatProgress({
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
    await enqueueMessengerImportChatContactsJob({
      payload: job.payload,
      delayMs,
    });
  } else {
    await enqueueMessengerImportChatMessagesJob({
      payload: job.payload,
      delayMs,
    });
  }

  return true;
};
