import { isDefined } from 'twenty-sdk/utils';

import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

export const getInstagramSyncProgress = ({
  processedConversationCount,
  totalConversationCount,
}: Pick<
  InstagramHistoryImportState,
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
