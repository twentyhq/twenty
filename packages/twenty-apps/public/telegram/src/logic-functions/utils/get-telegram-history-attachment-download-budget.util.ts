import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type TelegramAttachmentDownloadBudget } from 'src/logic-functions/types/telegram-attachment-download-budget.type';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';

// The rest of Unipile's quota is kept for live messages
const TELEGRAM_HISTORY_ATTACHMENT_DOWNLOAD_SHARE = 0.9;

// Unipile's own count is atomic, includes live downloads and follows its real window, unlike a counter of ours
export const getTelegramHistoryAttachmentDownloadBudget = (
  connectedAccountId: string,
): TelegramAttachmentDownloadBudget => {
  const pausedUntilKey = getTelegramConnectionKvKey({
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
        Math.floor(limit * TELEGRAM_HISTORY_ATTACHMENT_DOWNLOAD_SHARE)
      ) {
        await kv.set(pausedUntilKey, resetAtMs);
      }
    },
  };
};
