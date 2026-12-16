import { isDefined } from 'twenty-sdk/utils';

import { type InstagramHistoryImportChatProgress } from 'src/logic-functions/types/instagram-history-import-chat-progress.type';
import { getActiveInstagramHistoryImportState } from 'src/logic-functions/utils/get-active-instagram-history-import-state.util';
import { saveInstagramHistoryImportChatProgress } from 'src/logic-functions/utils/instagram-history-import-kv.util';

export const finishInstagramHistoryImportChat = async ({
  connectedAccountId,
  runId,
  chatId,
  status,
  error,
}: {
  connectedAccountId: string;
  runId: string;
  chatId: string;
  status: Exclude<InstagramHistoryImportChatProgress['status'], 'IMPORTING'>;
  error?: InstagramHistoryImportChatProgress['error'];
}): Promise<boolean> => {
  if (
    !isDefined(
      await getActiveInstagramHistoryImportState({
        connectedAccountId,
        runId,
      }),
    )
  ) {
    return false;
  }

  await saveInstagramHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId,
    progress: { status, error },
  });

  console.log(
    `[instagram] history run ${runId} conversation ${chatId}: ${status}${isDefined(error) ? ` (${error.code}: ${error.message})` : ''}`,
  );

  return true;
};
