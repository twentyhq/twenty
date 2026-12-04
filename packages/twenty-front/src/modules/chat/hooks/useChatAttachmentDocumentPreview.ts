import { isNonEmptyString, isNull, isUndefined } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CHAT_ATTACHMENT_PDF_PREVIEW_MAX_SIZE_IN_BYTES } from '@/chat/constants/ChatAttachmentPdfPreviewMaxSizeInBytes';
import { CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS } from '@/chat/constants/ChatAttachmentTextPreviewExtensions';
import { CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH } from '@/chat/constants/ChatAttachmentTextPreviewMaxLength';
import { chatAttachmentDocumentPreviewFamilyState } from '@/chat/states/chatAttachmentDocumentPreviewFamilyState';
import { type ChatAttachmentDocumentPreview } from '@/chat/types/ChatAttachmentDocumentPreview';
import { renderPdfFirstPageToDataUrl } from '@/chat/utils/renderPdfFirstPageToDataUrl';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

const PDF_PREVIEW_WIDTH_IN_PIXELS = 192;

const fetchAttachmentPreviewBlob = async ({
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

const loadDocumentPreview = async ({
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

  const text = await blob
    .slice(0, CHAT_ATTACHMENT_TEXT_PREVIEW_MAX_LENGTH)
    .text();

  return { type: 'text', text };
};

export const useChatAttachmentDocumentPreview = ({
  fileName,
  file,
  url,
  cacheKey,
  shouldLoad,
}: {
  fileName: string;
  file?: File;
  url?: string;
  cacheKey?: string;
  shouldLoad: boolean;
}) => {
  const store = useStore();
  const [preview, setPreview] = useState<
    ChatAttachmentDocumentPreview | null | undefined
  >(() =>
    isDefined(cacheKey)
      ? store.get(
          chatAttachmentDocumentPreviewFamilyState.atomFamily({ cacheKey }),
        )
      : undefined,
  );

  const extension = getFileNameAndExtension(fileName).extension.toLowerCase();
  const isPreviewable =
    extension === '.pdf' ||
    CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS.includes(extension);
  const hasSource = isDefined(file) || isNonEmptyString(url);

  useEffect(() => {
    if (!shouldLoad || !isPreviewable || !hasSource || !isUndefined(preview)) {
      return;
    }

    const abortController = new AbortController();

    const loadBlob = async () =>
      isDefined(file)
        ? file
        : fetchAttachmentPreviewBlob({
            url: url ?? '',
            extension,
            signal: abortController.signal,
          });

    loadBlob()
      .then((blob) =>
        isNull(blob) ? null : loadDocumentPreview({ extension, blob }),
      )
      .then((loadedPreview) => {
        if (abortController.signal.aborted) {
          return;
        }

        if (isDefined(cacheKey)) {
          store.set(
            chatAttachmentDocumentPreviewFamilyState.atomFamily({ cacheKey }),
            loadedPreview,
          );
        }

        setPreview(loadedPreview);
      })
      .catch(() => undefined);

    return () => abortController.abort();
  }, [
    cacheKey,
    extension,
    file,
    hasSource,
    isPreviewable,
    preview,
    shouldLoad,
    store,
    url,
  ]);

  return preview ?? undefined;
};
