import { isDefined } from 'twenty-sdk/utils';

import { type MessengerHistoryImportChatJob } from 'src/logic-functions/types/messenger-history-import-chat-job.type';
import { finishMessengerHistoryImportChat } from 'src/logic-functions/utils/finish-messenger-history-import-chat.util';
import { getMessengerHistoryImportChatJobId } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';
import { getMessengerHistoryImportChatProgress } from 'src/logic-functions/utils/messenger-history-import-kv.util';
import { scheduleNextMessengerHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-messenger-history-import-contacts.util';

export const recordMessengerHistoryImportChatJobFailure = async ({
  job,
  message,
}: {
  job: MessengerHistoryImportChatJob;
  message: string;
}): Promise<void> => {
  const { connectedAccountId, runId, chat } = job.payload;
  const progress = await getMessengerHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId: chat.id,
  });

  // onJobFailure also runs after the handler recorded its own failure, or once a later job took the conversation over
  if (
    progress?.status !== 'IMPORTING' ||
    !isDefined(progress.job) ||
    getMessengerHistoryImportChatJobId(progress.job) !==
      getMessengerHistoryImportChatJobId(job)
  ) {
    return;
  }

  console.log(
    `[messenger] history run ${runId} conversation ${chat.id}: ${job.kind} job ended without settling it: ${message}`,
  );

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
    error: { code: 'UNKNOWN', message },
  });
};
