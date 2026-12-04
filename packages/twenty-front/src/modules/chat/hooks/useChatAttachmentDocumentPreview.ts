import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS } from '@/chat/constants/ChatAttachmentTextPreviewExtensions';
import { type ChatAttachmentDocumentPreview } from '@/chat/types/ChatAttachmentDocumentPreview';
import { loadChatAttachmentDocumentPreview } from '@/chat/utils/loadChatAttachmentDocumentPreview';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

export const useChatAttachmentDocumentPreview = ({
  fileName,
  file,
}: {
  fileName: string;
  file?: File;
}) => {
  const [preview, setPreview] = useState<ChatAttachmentDocumentPreview | null>(
    null,
  );

  const extension = getFileNameAndExtension(fileName).extension.toLowerCase();
  const isPreviewable =
    extension === '.pdf' ||
    CHAT_ATTACHMENT_TEXT_PREVIEW_EXTENSIONS.includes(extension);

  useEffect(() => {
    if (!isPreviewable || !isDefined(file)) {
      return;
    }

    let isCancelled = false;

    loadChatAttachmentDocumentPreview({ extension, blob: file })
      .then((loadedPreview) => {
        if (!isCancelled) {
          setPreview(loadedPreview);
        }
      })
      .catch(() => undefined);

    return () => {
      isCancelled = true;
    };
  }, [extension, file, isPreviewable]);

  return preview;
};
