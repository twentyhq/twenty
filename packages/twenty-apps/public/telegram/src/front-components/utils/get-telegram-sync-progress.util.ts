import { isDefined } from 'twenty-sdk/utils';

import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export const getTelegramSyncProgress = ({
  processedConversationCount,
  totalConversationCount,
}: Pick<
  TelegramHistoryImportState,
  'processedConversationCount' | 'totalConversationCount'
>): number => {
  if (!isDefined(totalConversationCount) || totalConversationCount <= 0) {
    return 1;
  }

  return Math.min(
    99,
    Math.max(
      1,
      Math.floor((processedConversationCount / totalConversationCount) * 100),
    ),
  );
};
