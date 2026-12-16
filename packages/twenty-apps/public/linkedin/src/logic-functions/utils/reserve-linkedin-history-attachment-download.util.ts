import { kv } from 'twenty-sdk/logic-function';

import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';

// Unipile rate limiter default for each LinkedIn route and account (developer.unipile.com/v2.0/docs/provider-limits-and-restrictions)
const LINKEDIN_ATTACHMENT_DOWNLOADS_PER_DAY = 100;

// The rest of the quota is kept for live messages
const LINKEDIN_HISTORY_ATTACHMENT_DOWNLOADS_PER_DAY = Math.floor(
  LINKEDIN_ATTACHMENT_DOWNLOADS_PER_DAY * 0.9,
);

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

// Counted over the trailing 24 hours: Unipile's day window starts at its first request, live ones included
export const reserveLinkedinHistoryAttachmentDownload = async (
  connectedAccountId: string,
): Promise<boolean> => {
  const key = getLinkedinConnectionKvKey({
    kind: 'history-attachment-downloads',
    connectedAccountId,
  });
  const nowMs = Date.now();
  const downloadTimestamps = ((await kv.get<number[]>(key)) ?? []).filter(
    (downloadTimestamp) => downloadTimestamp > nowMs - DAY_MILLISECONDS,
  );

  if (
    downloadTimestamps.length >= LINKEDIN_HISTORY_ATTACHMENT_DOWNLOADS_PER_DAY
  ) {
    return false;
  }

  await kv.set(key, [...downloadTimestamps, nowMs]);

  return true;
};
