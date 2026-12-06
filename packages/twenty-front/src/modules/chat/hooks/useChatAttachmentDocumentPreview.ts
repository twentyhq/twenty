import { isNonEmptyString, isNull, isUndefined } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS } from '@/chat/constants/ChatAttachmentTextPreviewExtensions';
import { useStableMediaUrl } from '@/chat/hooks/useStableMediaUrl';
import { chatAttachmentDocumentPreviewFamilyState } from '@/chat/states/chatAttachmentDocumentPreviewFamilyState';
import { type ChatAttachmentDocumentPreview } from '@/chat/types/ChatAttachmentDocumentPreview';
import { fetchChatAttachmentPreviewBlob } from '@/chat/utils/fetchChatAttachmentPreviewBlob';
import { loadChatAttachmentDocumentPreview } from '@/chat/utils/loadChatAttachmentDocumentPreview';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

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
  const { mediaUrl, hasMediaFailedToLoad, handleMediaError } =
    useStableMediaUrl(url);
  const hasSource =
    isDefined(file) || (isNonEmptyString(mediaUrl) && !hasMediaFailedToLoad);

  useEffect(() => {
    if (isDefined(preview) && isDefined(cacheKey)) {
      const cachedPreviewAtom =
        chatAttachmentDocumentPreviewFamilyState.atomFamily({ cacheKey });

      if (isUndefined(store.get(cachedPreviewAtom))) {
        store.set(cachedPreviewAtom, preview);
      }
    }

    if (!shouldLoad || !isPreviewable || !hasSource || !isUndefined(preview)) {
      return;
    }

    const abortController = new AbortController();

    const loadBlob = async () =>
      isDefined(file)
        ? file
        : fetchChatAttachmentPreviewBlob({
            url: mediaUrl ?? '',
            extension,
            signal: abortController.signal,
          });

    loadBlob()
      .then((blob) => {
        if (isUndefined(blob) || isNull(blob)) {
          return blob;
        }

        return loadChatAttachmentDocumentPreview({ extension, blob });
      })
      .then((loadedPreview) => {
        if (abortController.signal.aborted) {
          return;
        }

        if (isUndefined(loadedPreview)) {
          handleMediaError();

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
      .catch(() => {
        if (!abortController.signal.aborted) {
          handleMediaError();
        }
      });

    return () => abortController.abort();
  }, [
    cacheKey,
    extension,
    file,
    handleMediaError,
    hasSource,
    isPreviewable,
    mediaUrl,
    preview,
    shouldLoad,
    store,
  ]);

  return preview ?? undefined;
};
