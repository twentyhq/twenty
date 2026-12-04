import { CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES } from '@/chat/constants/ChatAttachmentPdfPreviewMaxSizeInBytes';
import { CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH } from '@/chat/constants/ChatAttachmentTextPreviewMaxLength';

export const fetchChatAttachmentPreviewBlob = async ({
  url,
  extension,
  signal,
}: {
  url: string;
  extension: string;
  signal: AbortSignal;
}): Promise<Blob | null> => {
  const response = await fetch(url, {
    signal,
    headers:
      extension === '.pdf'
        ? undefined
        : { Range: `bytes=0-${CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH - 1}` },
  });

  const contentLength = Number(response.headers.get('content-length'));
  const isTooLargeToPreview =
    extension === '.pdf' &&
    contentLength > CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES;

  if (!response.ok || isTooLargeToPreview) {
    await response.body?.cancel();

    return null;
  }

  return response.blob();
};
