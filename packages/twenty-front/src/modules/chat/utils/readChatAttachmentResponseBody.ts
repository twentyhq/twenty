import { isDefined } from 'twenty-shared/utils';

export const readChatAttachmentResponseBody = async ({
  response,
  maxSizeInBytes,
}: {
  response: Response;
  maxSizeInBytes: number;
}): Promise<{ blob: Blob; isTruncated: boolean }> => {
  const reader = response.body?.getReader();

  if (!isDefined(reader)) {
    const blob = await response.blob();

    return {
      blob: blob.slice(0, maxSizeInBytes),
      isTruncated: blob.size > maxSizeInBytes,
    };
  }

  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let receivedSizeInBytes = 0;

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      return { blob: new Blob(chunks), isTruncated: false };
    }

    chunks.push(new Uint8Array(value));
    receivedSizeInBytes += value.byteLength;

    if (receivedSizeInBytes > maxSizeInBytes) {
      await reader.cancel();

      return {
        blob: new Blob(chunks).slice(0, maxSizeInBytes),
        isTruncated: true,
      };
    }
  }
};
