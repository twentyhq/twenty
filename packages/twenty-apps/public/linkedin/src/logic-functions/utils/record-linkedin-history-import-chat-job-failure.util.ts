import { isDefined } from 'twenty-sdk/utils';

import { type LinkedinHistoryImportChatJob } from 'src/logic-functions/types/linkedin-history-import-chat-job.type';
import { finishLinkedinHistoryImportChat } from 'src/logic-functions/utils/finish-linkedin-history-import-chat.util';
import { getLinkedinHistoryImportChatJobId } from 'src/logic-functions/utils/get-linkedin-history-import-job-id.util';
import { getLinkedinHistoryImportChatProgress } from 'src/logic-functions/utils/linkedin-history-import-kv.util';
import { scheduleNextLinkedinHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-linkedin-history-import-contacts.util';

export const recordLinkedinHistoryImportChatJobFailure = async ({
  job,
  message,
}: {
  job: LinkedinHistoryImportChatJob;
  message: string;
}): Promise<void> => {
  const { connectedAccountId, runId, chat } = job.payload;
  const progress = await getLinkedinHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId: chat.id,
  });

  // onJobFailure also runs after the handler recorded its own failure, or once a later job took the conversation over
  if (
    progress?.status !== 'IMPORTING' ||
    !isDefined(progress.job) ||
    getLinkedinHistoryImportChatJobId(progress.job) !==
      getLinkedinHistoryImportChatJobId(job)
  ) {
    return;
  }

  console.log(
    `[linkedin] history run ${runId} conversation ${chat.id}: ${job.kind} job ended without settling it: ${message}`,
  );

  if (job.kind === 'CONTACTS') {
    await scheduleNextLinkedinHistoryImportContacts({
      connectedAccountId,
      runId,
      afterChatId: chat.id,
    });
  }

  await finishLinkedinHistoryImportChat({
    connectedAccountId,
    runId,
    chatId: chat.id,
    status: 'FAILED',
    error: { code: 'UNKNOWN', message },
  });
};
