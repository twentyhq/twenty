import { isDefined } from 'twenty-sdk/utils';

import {
  getMessengerHistoryImportChatProgress,
  getMessengerHistoryImportPlanning,
} from 'src/logic-functions/utils/messenger-history-import-kv.util';
import { scheduleMessengerHistoryImportChatJob } from 'src/logic-functions/utils/schedule-messenger-history-import-chat-job.util';

// Contact jobs run one after another: people are found then created by username, so two jobs sharing a member would both create it
export const scheduleNextMessengerHistoryImportContacts = async ({
  connectedAccountId,
  runId,
  afterChatId,
}: {
  connectedAccountId: string;
  runId: string;
  afterChatId?: string;
}): Promise<void> => {
  const run = { connectedAccountId, runId };
  const { chatIds = [] } = await getMessengerHistoryImportPlanning(run);
  const startIndex = isDefined(afterChatId)
    ? chatIds.indexOf(afterChatId) + 1
    : 0;

  for (const chatId of chatIds.slice(startIndex)) {
    const progress = await getMessengerHistoryImportChatProgress({
      ...run,
      chatId,
    });

    // Already handed over, by an earlier attempt of the same job
    if (progress?.status === 'IMPORTING' && progress.job?.kind === 'CONTACTS') {
      return;
    }

    if (progress?.status !== 'PENDING' || !isDefined(progress.chat)) {
      continue;
    }

    await scheduleMessengerHistoryImportChatJob({
      job: {
        kind: 'CONTACTS',
        payload: { connectedAccountId, runId, chat: progress.chat },
      },
    });

    return;
  }
};
