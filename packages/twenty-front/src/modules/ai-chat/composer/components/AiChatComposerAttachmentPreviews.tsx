import { useAiChatFileUpload } from '@/ai-chat/composer/hooks/useAiChatFileUpload';
import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { aiChatComposerUploadingFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerUploadingFilesFamilyState';
import { type AiChatComposerAttachmentItem } from '@/ai-chat/composer/types/AiChatComposerAttachmentItem';
import { getAiChatComposerAttachmentItems } from '@/ai-chat/composer/utils/getAiChatComposerAttachmentItems';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { ChatAttachmentTile } from '@/chat/components/ChatAttachmentTile';
import { ChatComposerAttachments } from '@/chat/components/ChatComposerAttachments';
import { getFieldFilesValueFromFilePart } from '@/chat/utils/getFieldFilesValueFromFilePart';
import { revokeFileObjectUrl } from '@/chat/utils/revokeFileObjectUrl';
import { filePreviewState } from '@/ui/field/display/states/filePreviewState';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { isDefined } from 'twenty-shared/utils';

export const AiChatComposerAttachmentPreviews = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const { retryUpload } = useAiChatFileUpload();
  const [aiChatComposerUploadingFiles, setAiChatComposerUploadingFiles] =
    useAtomFamilyState(aiChatComposerUploadingFilesFamilyState, { threadId });
  const [aiChatComposerAttachments, setAiChatComposerAttachments] =
    useAtomFamilyState(aiChatComposerAttachmentsFamilyState, { threadId });
  const [aiChatComposerLocalFiles, setAiChatComposerLocalFiles] =
    useAtomFamilyState(aiChatComposerLocalFilesFamilyState, { threadId });
  const setFilePreview = useSetAtomState(filePreviewState);

  const items = getAiChatComposerAttachmentItems({
    attachments: aiChatComposerAttachments,
    uploadingFiles: aiChatComposerUploadingFiles,
    localFiles: aiChatComposerLocalFiles,
  });

  const handleRemove = ({
    localFile,
    attachment,
  }: AiChatComposerAttachmentItem) => {
    if (isDefined(attachment)) {
      setAiChatComposerAttachments(
        aiChatComposerAttachments.filter(
          (currentAttachment) => currentAttachment !== attachment,
        ),
      );
    }

    if (!isDefined(localFile)) {
      return;
    }

    setAiChatComposerUploadingFiles(
      aiChatComposerUploadingFiles.filter((file) => file !== localFile.file),
    );
    setAiChatComposerLocalFiles(
      aiChatComposerLocalFiles.filter(
        (currentLocalFile) => currentLocalFile !== localFile,
      ),
    );
    revokeFileObjectUrl(localFile.file);
  };

  return (
    <ChatComposerAttachments hasAttachments={items.length > 0}>
      {items.map((item) => {
        const { key, fileName, localFile, attachment, isUploading } = item;

        return (
          <ChatAttachmentTile
            key={key}
            fileName={fileName}
            file={localFile?.file}
            url={attachment?.url}
            isUploading={isUploading}
            hasUploadFailed={localFile?.hasUploadFailed}
            onRetry={
              isDefined(localFile)
                ? () => retryUpload({ file: localFile.file, threadId })
                : undefined
            }
            onClick={
              isDefined(attachment)
                ? () =>
                    setFilePreview(getFieldFilesValueFromFilePart(attachment))
                : undefined
            }
            onRemove={() => handleRemove(item)}
          />
        );
      })}
    </ChatComposerAttachments>
  );
};
