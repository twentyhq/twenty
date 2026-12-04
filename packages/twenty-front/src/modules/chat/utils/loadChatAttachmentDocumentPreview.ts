import { isDefined } from 'twenty-shared/utils';

import { CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES } from '@/chat/constants/ChatAttachmentPdfPreviewMaxSizeInBytes';
import { CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH } from '@/chat/constants/ChatAttachmentTextPreviewMaxLength';
import { type ChatAttachmentDocumentPreview } from '@/chat/types/ChatAttachmentDocumentPreview';
import { renderPdfFirstPageToDataUrl } from '@/chat/utils/renderPdfFirstPageToDataUrl';

const PDF_PREVIEW_WIDTH_IN_PIXELS = 192;

export const loadChatAttachmentDocumentPreview = async ({
  extension,
  blob,
}: {
  extension: string;
  blob: Blob;
}): Promise<ChatAttachmentDocumentPreview | null> => {
  if (extension === '.pdf') {
    if (blob.size > CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES) {
      return null;
    }

    const imageUrl = await renderPdfFirstPageToDataUrl({
      data: await blob.arrayBuffer(),
      widthInPixels: PDF_PREVIEW_WIDTH_IN_PIXELS,
    });

    return isDefined(imageUrl) ? { type: 'pdf', imageUrl } : null;
  }

  const text = new TextDecoder().decode(
    await blob.slice(0, CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH).arrayBuffer(),
    { stream: true },
  );

  return { type: 'text', text };
};
