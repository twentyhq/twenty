import { isDefined } from 'twenty-sdk/utils';

import { type LinkedinHistoryImportState } from 'src/types/linkedin-history-import-state.type';

export const getLinkedinSyncProgress = (
  historyImport: LinkedinHistoryImportState,
): number => {
  const { processedConversationCount, totalConversationCount } = historyImport;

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
