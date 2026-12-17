import { isDefined } from 'twenty-sdk/utils';

import { type InstagramHistoryImportChatJob } from 'src/logic-functions/types/instagram-history-import-chat-job.type';
import { finishInstagramHistoryImportChat } from 'src/logic-functions/utils/finish-instagram-history-import-chat.util';
import { getInstagramHistoryImportChatJobId } from 'src/logic-functions/utils/get-instagram-history-import-job-id.util';
import { getInstagramHistoryImportChatProgress } from 'src/logic-functions/utils/instagram-history-import-kv.util';
import { scheduleNextInstagramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-instagram-history-import-contacts.util';

export const recordInstagramHistoryImportChatJobFailure = async ({
  job,
  message,
}: {
  job: InstagramHistoryImportChatJob;
  message: string;
}): Promise<void> => {
  const { connectedAccountId, runId, chat } = job.payload;
  const progress = await getInstagramHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId: chat.id,
  });

  // onJobFailure also runs after the handler recorded its own failure, or once a later job took the conversation over
  if (
    progress?.status !== 'IMPORTING' ||
    !isDefined(progress.job) ||
    getInstagramHistoryImportChatJobId(progress.job) !==
      getInstagramHistoryImportChatJobId(job)
  ) {
    return;
  }

  console.log(
    `[instagram] history run ${runId} conversation ${chat.id}: ${job.kind} job ended without settling it: ${message}`,
  );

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
    error: { code: 'UNKNOWN', message },
  });
};
