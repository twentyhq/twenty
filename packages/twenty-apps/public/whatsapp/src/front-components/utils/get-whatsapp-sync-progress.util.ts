import { isDefined } from 'twenty-sdk/utils';

import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

export const getWhatsappSyncProgress = ({
  processedConversationCount,
  totalConversationCount,
}: Pick<
  WhatsappHistoryImportState,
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
