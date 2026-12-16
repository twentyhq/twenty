import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  MESSENGER_ATTACHMENT_DOWNLOAD_WINDOW_MILLISECONDS,
  MESSENGER_HISTORY_ATTACHMENT_DOWNLOADS_PER_WINDOW,
} from 'src/constants/messenger-attachments.constant';
import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';

type MessengerAttachmentDownloadWindow = {
  startedAtMs: number;
  downloadCount: number;
};

export const reserveMessengerHistoryAttachmentDownload = async (
  connectedAccountId: string,
): Promise<boolean> => {
  const key = getMessengerConnectionKvKey({
    kind: 'history-attachment-downloads',
    connectedAccountId,
  });
  const nowMs = Date.now();
  const storedWindow = await kv.get<MessengerAttachmentDownloadWindow>(key);
  const downloadWindow =
    isDefined(storedWindow) &&
    nowMs - storedWindow.startedAtMs <
      MESSENGER_ATTACHMENT_DOWNLOAD_WINDOW_MILLISECONDS
      ? storedWindow
      : { startedAtMs: nowMs, downloadCount: 0 };

  if (
    downloadWindow.downloadCount >=
    MESSENGER_HISTORY_ATTACHMENT_DOWNLOADS_PER_WINDOW
  ) {
    return false;
  }

  await kv.set<MessengerAttachmentDownloadWindow>(key, {
    ...downloadWindow,
    downloadCount: downloadWindow.downloadCount + 1,
  });

  return true;
};
