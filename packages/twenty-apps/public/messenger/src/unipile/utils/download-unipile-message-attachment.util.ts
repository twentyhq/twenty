import { UnipileMessaging } from '@unipile/sdk';

import { type UnipileRateLimit } from 'src/unipile/types/unipile-rate-limit.type';
import { getUnipileRateLimit } from 'src/unipile/utils/get-unipile-rate-limit.util';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';
import { readStreamWithinSizeLimitOrThrow } from 'src/utils/read-stream-within-size-limit.util';

export const downloadUnipileMessageAttachment = async ({
  accountId,
  chatId,
  messageId,
  attachmentId,
  maxSizeBytes,
  deadlineAtMs,
}: {
  accountId: string;
  chatId: string;
  messageId: string;
  attachmentId: string;
  maxSizeBytes: number;
  deadlineAtMs: number;
}): Promise<{ content: Buffer; rateLimit: UnipileRateLimit | undefined }> => {
  const signal = AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1));
  const { data, response } = await requestUnipile(
    'download message attachment',
    () =>
      new UnipileMessaging().getMessageAttachment({
        ...getUnipileRequestOptions(),
        parseAs: 'stream',
        signal,
        path: {
          account_id: accountId,
          chat_id: chatId,
          message_id: messageId,
          attachment_id: attachmentId,
        },
      }),
    { deadlineAtMs },
  );

  if (!(data instanceof ReadableStream)) {
    throw new Error('Unipile returned no attachment content');
  }

  return {
    content: await readStreamWithinSizeLimitOrThrow({
      stream: data,
      maxSizeBytes,
    }),
    rateLimit: getUnipileRateLimit(response.headers),
  };
};
