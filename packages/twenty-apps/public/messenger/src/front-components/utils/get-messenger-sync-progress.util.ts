import { isDefined } from 'twenty-sdk/utils';

import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export const getMessengerSyncProgress = ({
  processedConversationCount,
  totalConversationCount,
}: Pick<
  MessengerHistoryImportState,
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
