import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';

export const sortAiChatComposerAttachmentsBySelection = ({
  attachments,
  localFiles,
}: {
  attachments: AiChatFileUIPart[];
  localFiles: Pick<AiChatComposerLocalFile, 'fileId'>[];
}) => {
  const getSelectionIndex = ({ fileId }: Pick<AiChatFileUIPart, 'fileId'>) =>
    localFiles.findIndex((localFile) => localFile.fileId === fileId);

  return [...attachments].sort(
    (firstAttachment, secondAttachment) =>
      getSelectionIndex(firstAttachment) - getSelectionIndex(secondAttachment),
  );
};
