import { isDefined } from 'twenty-sdk/utils';

import { type WhatsappHistoryImportChatJob } from 'src/logic-functions/types/whatsapp-history-import-chat-job.type';
import { finishWhatsappHistoryImportChat } from 'src/logic-functions/utils/finish-whatsapp-history-import-chat.util';
import { getWhatsappHistoryImportChatJobId } from 'src/logic-functions/utils/get-whatsapp-history-import-job-id.util';
import { getWhatsappHistoryImportChatProgress } from 'src/logic-functions/utils/whatsapp-history-import-kv.util';
import { scheduleNextWhatsappHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-whatsapp-history-import-contacts.util';

export const recordWhatsappHistoryImportChatJobFailure = async ({
  job,
  message,
}: {
  job: WhatsappHistoryImportChatJob;
  message: string;
}): Promise<void> => {
  const { connectedAccountId, runId, chat } = job.payload;
  const progress = await getWhatsappHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId: chat.id,
  });

  // onJobFailure also runs after the handler recorded its own failure, or once a later job took the conversation over
  if (
    progress?.status !== 'IMPORTING' ||
    !isDefined(progress.job) ||
    getWhatsappHistoryImportChatJobId(progress.job) !==
      getWhatsappHistoryImportChatJobId(job)
  ) {
    return;
  }

  console.log(
    `[whatsapp] history run ${runId} conversation ${chat.id}: ${job.kind} job ended without settling it: ${message}`,
  );

  if (job.kind === 'CONTACTS') {
    await scheduleNextWhatsappHistoryImportContacts({
      connectedAccountId,
      runId,
      afterChatId: chat.id,
    });
  }

  await finishWhatsappHistoryImportChat({
    connectedAccountId,
    runId,
    chatId: chat.id,
    status: 'FAILED',
    error: { code: 'UNKNOWN', message },
  });
};
