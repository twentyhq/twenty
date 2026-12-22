import { isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ATTACHMENT_DOWNLOAD_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-attachment-download-timeout-ms';
import { GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES } from 'src/logic-functions/constants/google-chat-attachment-max-size-bytes';
import { type GoogleChatAttachmentDownload } from 'src/logic-functions/types/google-chat-attachment-download.type';
import { buildGoogleChatMediaDownloadUrl } from 'src/logic-functions/utils/build-google-chat-media-download-url';
import { readResponseBodyUpTo } from 'src/logic-functions/utils/read-response-body-up-to';

const DOWNLOAD_FAILED = { success: false, reason: 'DOWNLOAD_FAILED' } as const;
const TOO_LARGE = { success: false, reason: 'TOO_LARGE' } as const;

export const downloadGoogleChatAttachment = async ({
  accessToken,
  mediaResourceName,
  timeoutMs = GOOGLE_CHAT_ATTACHMENT_DOWNLOAD_TIMEOUT_MS,
}: {
  accessToken: string;
  mediaResourceName: string;
  timeoutMs?: number;
}): Promise<GoogleChatAttachmentDownload> => {
  const url = buildGoogleChatMediaDownloadUrl(mediaResourceName);

  if (!isDefined(url)) {
    return DOWNLOAD_FAILED;
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok || isNull(response.body)) {
      await response.body?.cancel().catch(() => undefined);
      console.warn(
        `[google-chat] attachment download refused with status ${response.status}`,
      );

      return DOWNLOAD_FAILED;
    }

    // The header is only a shortcut, the read below enforces the limit
    if (
      Number(response.headers.get('content-length')) >
      GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES
    ) {
      await response.body.cancel().catch(() => undefined);

      return TOO_LARGE;
    }

    const bytes = await readResponseBodyUpTo({
      body: response.body,
      maxSizeBytes: GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES,
    });

    return isDefined(bytes) ? { success: true, bytes } : TOO_LARGE;
  } catch {
    console.warn('[google-chat] attachment download did not complete');

    return DOWNLOAD_FAILED;
  }
};
