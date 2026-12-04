import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS } from '@/chat/constants/ChatAttachmentTextPreviewExtensions';
import { CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH } from '@/chat/constants/ChatAttachmentTextPreviewMaxLength';
import { type ChatAttachmentDocumentPreview } from '@/chat/types/ChatAttachmentDocumentPreview';
import { renderPdfFirstPageToDataUrl } from '@/chat/utils/renderPdfFirstPageToDataUrl';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

const PDF_PREVIEW_WIDTH_IN_PIXELS = 192;

const loadDocumentPreview = async ({
  extension,
  blob,
}: {
  extension: string;
  blob: Blob;
}): Promise<ChatAttachmentDocumentPreview | undefined> => {
  if (extension === '.pdf') {
    const imageUrl = await renderPdfFirstPageToDataUrl({
      data: await blob.arrayBuffer(),
      widthInPixels: PDF_PREVIEW_WIDTH_IN_PIXELS,
    });

    return isDefined(imageUrl) ? { type: 'pdf', imageUrl } : undefined;
  }

  const text = await blob
    .slice(0, CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH)
    .text();

  return { type: 'text', text };
};

export const useChatAttachmentDocumentPreview = ({
  fileName,
  localFile,
  url,
}: {
  fileName: string;
  localFile?: File;
  url?: string;
}) => {
  const [preview, setPreview] = useState<ChatAttachmentDocumentPreview>();

  const extension = getFileNameAndExtension(fileName).extension.toLowerCase();
  const isPreviewable =
    extension === '.pdf' ||
    CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS.includes(extension);

  useEffect(() => {
    const source = localFile ?? url;

    if (!isPreviewable || !isDefined(source) || source === '') {
      return;
    }

    let isCancelled = false;

    const loadBlob = async (): Promise<Blob> => {
      if (source instanceof File) {
        return source;
      }

      const response = await fetch(
        source,
        extension === '.pdf'
          ? undefined
          : {
              headers: {
                Range: `bytes=0-${CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH - 1}`,
              },
            },
      );

      return response.blob();
    };

    loadBlob()
      .then((blob) => loadDocumentPreview({ extension, blob }))
      .then((loadedPreview) => {
        if (!isCancelled) {
          setPreview(loadedPreview);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setPreview(undefined);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [extension, isPreviewable, localFile, url]);

  return preview;
};
