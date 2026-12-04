import { isDefined } from 'twenty-shared/utils';

import { type AiChatComposerAttachmentItem } from '@/ai-chat/composer/types/AiChatComposerAttachmentItem';
import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';

export const getAiChatComposerAttachmentItems = ({
  attachments,
  uploadingFiles,
  localFiles,
}: {
  attachments: AiChatFileUIPart[];
  uploadingFiles: File[];
  localFiles: AiChatComposerLocalFile[];
}): AiChatComposerAttachmentItem[] => {
  const getSelectionIndex = (localFile: AiChatComposerLocalFile | undefined) =>
    isDefined(localFile) ? localFiles.indexOf(localFile) : -1;

  const attachmentItems = attachments.map((attachment) => {
    const localFile = localFiles.find(
      (candidate) => candidate.fileId === attachment.fileId,
    );

    return {
      key: localFile?.id ?? attachment.fileId,
      selectionIndex: getSelectionIndex(localFile),
      fileName: attachment.filename,
      localFile,
      attachment,
      isUploading: false,
    };
  });

  const pendingItems = localFiles
    .filter(
      (localFile) =>
        localFile.hasUploadFailed || uploadingFiles.includes(localFile.file),
    )
    .map((localFile) => ({
      key: localFile.id,
      selectionIndex: getSelectionIndex(localFile),
      fileName: localFile.file.name,
      localFile,
      isUploading: !localFile.hasUploadFailed,
    }));

  return [...attachmentItems, ...pendingItems].sort(
    (firstItem, secondItem) =>
      firstItem.selectionIndex - secondItem.selectionIndex,
  );
};
