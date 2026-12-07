import { CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES } from '@/chat/constants/ChatAttachmentPdfPreviewMaxSizeInBytes';
import { CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH } from '@/chat/constants/ChatAttachmentTextPreviewMaxLength';
import { readChatAttachmentResponseBody } from '@/chat/utils/readChatAttachmentResponseBody';

export const fetchChatAttachmentPreviewBlob = async ({
  url,
  extension,
  signal,
}: {
  url: string;
  extension: string;
  signal: AbortSignal;
}): Promise<Blob | null | undefined> => {
  const isPdf = extension === '.pdf';
  const response = await fetch(url, {
    signal,
    headers: isPdf
      ? undefined
      : { Range: `bytes=0-${CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH - 1}` },
  });

  if (!response.ok) {
    await response.body?.cancel();

    return undefined;
  }

  const { blob, isTruncated } = await readChatAttachmentResponseBody({
    response,
    maxSizeInBytes: isPdf
      ? CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES
      : CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH,
  });

  return isPdf && isTruncated ? null : blob;
};
