import { isNonEmptyString, isNull, isUndefined } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS } from '@/chat/constants/ChatAttachmentTextPreviewExtensions';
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
  const hasSource = isDefined(file) || isNonEmptyString(url);

  useEffect(() => {
    if (!shouldLoad || !isPreviewable || !hasSource || !isUndefined(preview)) {
      return;
    }

    const abortController = new AbortController();

    const loadBlob = async () =>
      isDefined(file)
        ? file
        : fetchChatAttachmentPreviewBlob({
            url: url ?? '',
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
        if (abortController.signal.aborted || isUndefined(loadedPreview)) {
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
