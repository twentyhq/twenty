import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type InstagramAttachmentDownloadBudget } from 'src/logic-functions/types/instagram-attachment-download-budget.type';
import { getInstagramConnectionKvKey } from 'src/logic-functions/utils/get-instagram-connection-kv-key.util';

// The rest of Unipile's quota is kept for live messages
const INSTAGRAM_HISTORY_ATTACHMENT_DOWNLOAD_SHARE = 0.9;

// Unipile's own count is atomic, includes live downloads and follows its real window, unlike a counter of ours
export const getInstagramHistoryAttachmentDownloadBudget = (
  connectedAccountId: string,
): InstagramAttachmentDownloadBudget => {
  const pausedUntilKey = getInstagramConnectionKvKey({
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
        Math.floor(limit * INSTAGRAM_HISTORY_ATTACHMENT_DOWNLOAD_SHARE)
      ) {
        await kv.set(pausedUntilKey, resetAtMs);
      }
    },
  };
};
