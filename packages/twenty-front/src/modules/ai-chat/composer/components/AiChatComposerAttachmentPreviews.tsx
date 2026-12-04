import { useAiChatFileUpload } from '@/ai-chat/composer/hooks/useAiChatFileUpload';
import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { aiChatComposerUploadingFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerUploadingFilesFamilyState';
import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';
import { ChatAttachmentTile } from '@/chat/components/ChatAttachmentTile';
import { ChatComposerAttachments } from '@/chat/components/ChatComposerAttachments';
import { getFieldFilesValueFromFilePart } from '@/chat/utils/getFieldFilesValueFromFilePart';
import { revokeFileObjectUrl } from '@/chat/utils/revokeFileObjectUrl';
import { filePreviewState } from '@/ui/field/display/states/filePreviewState';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { isDefined } from 'twenty-shared/utils';

type ComposerAttachmentItem = {
  key: string;
  selectionIndex: number;
  fileName: string;
  localFile?: AiChatComposerLocalFile;
  attachment?: AiChatFileUIPart;
  isUploading: boolean;
};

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

  const getSelectionIndex = (localFile: AiChatComposerLocalFile | undefined) =>
    isDefined(localFile) ? aiChatComposerLocalFiles.indexOf(localFile) : -1;

  const attachmentItems: ComposerAttachmentItem[] =
    aiChatComposerAttachments.map((attachment) => {
      const localFile = aiChatComposerLocalFiles.find(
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

  const pendingItems: ComposerAttachmentItem[] = aiChatComposerLocalFiles
    .filter(
      (localFile) =>
        localFile.hasUploadFailed ||
        aiChatComposerUploadingFiles.includes(localFile.file),
    )
    .map((localFile) => ({
      key: localFile.id,
      selectionIndex: getSelectionIndex(localFile),
      fileName: localFile.file.name,
      localFile,
      isUploading: !localFile.hasUploadFailed,
    }));

  const items = [...attachmentItems, ...pendingItems].sort(
    (firstItem, secondItem) =>
      firstItem.selectionIndex - secondItem.selectionIndex,
  );

  const handleRemove = ({ localFile, attachment }: ComposerAttachmentItem) => {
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
            localFile={localFile?.file}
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
