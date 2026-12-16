import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ATTACHMENT_DOWNLOAD_WINDOW_MILLISECONDS } from 'src/constants/linkedin-attachment-download-window-milliseconds.constant';
import { LINKEDIN_HISTORY_ATTACHMENT_DOWNLOADS_PER_WINDOW } from 'src/constants/linkedin-history-attachment-downloads-per-window.constant';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';

type LinkedinAttachmentDownloadWindow = {
  startedAtMs: number;
  downloadCount: number;
};

export const reserveLinkedinHistoryAttachmentDownload = async (
  connectedAccountId: string,
): Promise<boolean> => {
  const key = getLinkedinConnectionKvKey({
    kind: 'history-attachment-downloads',
    connectedAccountId,
  });
  const nowMs = Date.now();
  const storedWindow = await kv.get<LinkedinAttachmentDownloadWindow>(key);
  const downloadWindow =
    isDefined(storedWindow) &&
    nowMs - storedWindow.startedAtMs <
      LINKEDIN_ATTACHMENT_DOWNLOAD_WINDOW_MILLISECONDS
      ? storedWindow
      : { startedAtMs: nowMs, downloadCount: 0 };

  if (
    downloadWindow.downloadCount >=
    LINKEDIN_HISTORY_ATTACHMENT_DOWNLOADS_PER_WINDOW
  ) {
    return false;
  }

  await kv.set<LinkedinAttachmentDownloadWindow>(key, {
    ...downloadWindow,
    downloadCount: downloadWindow.downloadCount + 1,
  });

  return true;
};
