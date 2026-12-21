import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type WhatsappAttachmentDownloadBudget } from 'src/logic-functions/types/whatsapp-attachment-download-budget.type';
import { getWhatsappConnectionKvKey } from 'src/logic-functions/utils/get-whatsapp-connection-kv-key.util';

// The rest of Unipile's quota is kept for live messages
const WHATSAPP_HISTORY_ATTACHMENT_DOWNLOAD_SHARE = 0.9;

// Unipile's own count is atomic, includes live downloads and follows its real window, unlike a counter of ours
export const getWhatsappHistoryAttachmentDownloadBudget = (
  connectedAccountId: string,
): WhatsappAttachmentDownloadBudget => {
  const pausedUntilKey = getWhatsappConnectionKvKey({
    kind: 'history-attachment-downloads-paused-until',
    connectedAccountId,
  });

  return {
    isUsedUp: async () => {
      const pausedUntilMs = await kv.get<number>(pausedUntilKey);

      return isDefined(pausedUntilMs) && Date.now() < pausedUntilMs;
    },
    recordRateLimit: async ({ limit, remaining, resetAtMs }) => {
      if (
        limit - remaining >=
        Math.floor(limit * WHATSAPP_HISTORY_ATTACHMENT_DOWNLOAD_SHARE)
      ) {
        await kv.set(pausedUntilKey, resetAtMs);
      }
    },
  };
};
