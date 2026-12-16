import { isDefined } from 'twenty-sdk/utils';

import { type MessengerHistoryImportChatProgress } from 'src/logic-functions/types/messenger-history-import-chat-progress.type';
import { getActiveMessengerHistoryImportState } from 'src/logic-functions/utils/get-active-messenger-history-import-state.util';
import { saveMessengerHistoryImportChatProgress } from 'src/logic-functions/utils/messenger-history-import-kv.util';

export const finishMessengerHistoryImportChat = async ({
  connectedAccountId,
  runId,
  chatId,
  status,
  error,
}: {
  connectedAccountId: string;
  runId: string;
  chatId: string;
  status: Exclude<MessengerHistoryImportChatProgress['status'], 'IMPORTING'>;
  error?: MessengerHistoryImportChatProgress['error'];
}): Promise<boolean> => {
  if (
    !isDefined(
      await getActiveMessengerHistoryImportState({
        connectedAccountId,
        runId,
      }),
    )
  ) {
    return false;
  }

  await saveMessengerHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId,
    progress: { status, error },
  });

  console.log(
    `[messenger] history run ${runId} conversation ${chatId}: ${status}${isDefined(error) ? ` (${error.code}: ${error.message})` : ''}`,
  );

  return true;
};
