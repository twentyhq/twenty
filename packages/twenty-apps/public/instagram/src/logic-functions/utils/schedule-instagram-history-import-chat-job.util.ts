import { isDefined } from 'twenty-sdk/utils';

import { type InstagramHistoryImportChatJob } from 'src/logic-functions/types/instagram-history-import-chat-job.type';
import { enqueueInstagramImportChatContactsJob } from 'src/logic-functions/utils/enqueue-instagram-import-chat-contacts-job.util';
import { enqueueInstagramImportChatMessagesJob } from 'src/logic-functions/utils/enqueue-instagram-import-chat-messages-job.util';
import { getActiveInstagramHistoryImportState } from 'src/logic-functions/utils/get-active-instagram-history-import-state.util';
import {
  getInstagramHistoryImportChatProgress,
  saveInstagramHistoryImportChatProgress,
} from 'src/logic-functions/utils/instagram-history-import-kv.util';

// Saved before enqueuing, so a lost job is spotted and enqueued again when the state is refreshed
export const scheduleInstagramHistoryImportChatJob = async ({
  job,
  delayMs,
  recoveryCount,
}: {
  job: InstagramHistoryImportChatJob;
  delayMs?: number;
  recoveryCount?: number;
}): Promise<boolean> => {
  const { connectedAccountId, runId, chat } = job.payload;

  if (!isDefined(await getActiveInstagramHistoryImportState(job.payload))) {
    return false;
  }

  const chatProgressKey = { connectedAccountId, runId, chatId: chat.id };
  const previousProgress =
    await getInstagramHistoryImportChatProgress(chatProgressKey);

  await saveInstagramHistoryImportChatProgress({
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
    await enqueueInstagramImportChatContactsJob({
      payload: job.payload,
      delayMs,
    });
  } else {
    await enqueueInstagramImportChatMessagesJob({
      payload: job.payload,
      delayMs,
    });
  }

  return true;
};
