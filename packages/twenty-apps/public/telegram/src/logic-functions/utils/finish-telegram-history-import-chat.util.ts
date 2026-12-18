import { isDefined } from 'twenty-sdk/utils';

import { type TelegramHistoryImportChatProgress } from 'src/logic-functions/types/telegram-history-import-chat-progress.type';
import { getActiveTelegramHistoryImportState } from 'src/logic-functions/utils/get-active-telegram-history-import-state.util';
import { saveTelegramHistoryImportChatProgress } from 'src/logic-functions/utils/telegram-history-import-kv.util';

export const finishTelegramHistoryImportChat = async ({
  connectedAccountId,
  runId,
  chatId,
  status,
  error,
}: {
  connectedAccountId: string;
  runId: string;
  chatId: string;
  status: Exclude<TelegramHistoryImportChatProgress['status'], 'IMPORTING'>;
  error?: TelegramHistoryImportChatProgress['error'];
}): Promise<boolean> => {
  if (
    !isDefined(
      await getActiveTelegramHistoryImportState({
        connectedAccountId,
        runId,
      }),
    )
  ) {
    return false;
  }

  await saveTelegramHistoryImportChatProgress({
    connectedAccountId,
    runId,
    chatId,
    progress: { status, error },
  });

  console.log(
    `[telegram] history run ${runId} conversation ${chatId}: ${status}${isDefined(error) ? ` (${error.code}: ${error.message})` : ''}`,
  );

  return true;
};
