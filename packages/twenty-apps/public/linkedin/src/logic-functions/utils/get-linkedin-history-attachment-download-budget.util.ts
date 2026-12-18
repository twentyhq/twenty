import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type LinkedinAttachmentDownloadBudget } from 'src/logic-functions/types/linkedin-attachment-download-budget.type';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';

// The rest of Unipile's quota (100 a day per route, developer.unipile.com/v2.0/docs/provider-limits-and-restrictions) is kept for live messages
const LINKEDIN_HISTORY_ATTACHMENT_DOWNLOAD_SHARE = 0.9;

// Unipile's own count is atomic, includes live downloads and follows its real window, unlike a counter of ours
export const getLinkedinHistoryAttachmentDownloadBudget = (
  connectedAccountId: string,
): LinkedinAttachmentDownloadBudget => {
  const pausedUntilKey = getLinkedinConnectionKvKey({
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
        Math.floor(limit * LINKEDIN_HISTORY_ATTACHMENT_DOWNLOAD_SHARE)
      ) {
        await kv.set(pausedUntilKey, resetAtMs);
      }
    },
  };
};
