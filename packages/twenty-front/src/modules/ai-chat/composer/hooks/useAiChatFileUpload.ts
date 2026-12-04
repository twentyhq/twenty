import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { useDirectFileUpload } from '@/file/hooks/useDirectFileUpload';
import { formatFileSize } from '@/file/utils/formatFileSize';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { CODE_INTERPRETER_MAX_INPUT_FILE_SIZE_BYTES } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { v4 } from 'uuid';

import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';
import { FileFolder } from '~/generated-metadata/graphql';

export const useAiChatFileUpload = () => {
  const { uploadFile } = useDirectFileUpload();
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const store = useStore();

  const updateLocalFile = ({
    file,
    threadId,
    update,
  }: {
    file: File;
    threadId: string;
    update: Partial<Pick<AiChatComposerLocalFile, 'fileId' | 'status'>>;
  }) =>
    store.set(
      aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }),
      (previousLocalFiles) =>
        previousLocalFiles.map((localFile) =>
          localFile.file === file ? { ...localFile, ...update } : localFile,
        ),
    );

  const uploadComposerFile = async ({
    file,
    threadId,
  }: {
    file: File;
    threadId: string;
  }): Promise<AiChatFileUIPart | null> => {
    const localFilesAtom = aiChatComposerLocalFilesFamilyState.atomFamily({
      threadId,
    });
    const isStillSelected = () =>
      store.get(localFilesAtom).some((localFile) => localFile.file === file);
    const abortController = new AbortController();
    const unsubscribeFromLocalFiles = store.sub(localFilesAtom, () => {
      if (!isStillSelected()) {
        abortController.abort();
      }
    });

    try {
      const uploadedFile = await uploadFile(file, {
        fileFolder: FileFolder.AgentChat,
        signal: abortController.signal,
      });

      if (!isStillSelected()) {
        return null;
      }

      const attachment: AiChatFileUIPart = {
        filename: file.name,
        mediaType: file.type,
        url: uploadedFile.url,
        fileId: uploadedFile.id,
        type: 'file',
      };

      updateLocalFile({
        file,
        threadId,
        update: { fileId: uploadedFile.id, status: 'uploaded' },
      });
      const localFiles = store.get(localFilesAtom);
      const getSelectionIndex = ({
        fileId,
      }: Pick<AiChatFileUIPart, 'fileId'>) =>
        localFiles.findIndex((localFile) => localFile.fileId === fileId);

      store.set(
        aiChatComposerAttachmentsFamilyState.atomFamily({ threadId }),
        (previousUploadedFiles) =>
          [...previousUploadedFiles, attachment].sort(
            (firstAttachment, secondAttachment) =>
              getSelectionIndex(firstAttachment) -
              getSelectionIndex(secondAttachment),
          ),
      );

      return attachment;
    } catch {
      if (!abortController.signal.aborted) {
        updateLocalFile({ file, threadId, update: { status: 'failed' } });
      }

      return null;
    } finally {
      unsubscribeFromLocalFiles();
    }
  };

  const uploadFiles = async ({
    files,
    threadId,
  }: {
    files: File[];
    threadId: string;
  }) => {
    const acceptedFiles = files.filter((file) => {
      if (file.size <= CODE_INTERPRETER_MAX_INPUT_FILE_SIZE_BYTES) {
        return true;
      }

      const fileName = file.name;
      const maxUploadSize = formatFileSize(
        CODE_INTERPRETER_MAX_INPUT_FILE_SIZE_BYTES,
      );

      enqueueToast({
        status: 'error',
        children: t`Couldn't attach "${fileName}". Files must be ${maxUploadSize} or smaller.`,
      });

      return false;
    });

    if (!isNonEmptyArray(acceptedFiles)) {
      return [];
    }

    store.set(
      aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }),
      (previousLocalFiles) => [
        ...previousLocalFiles,
        ...acceptedFiles.map((file): AiChatComposerLocalFile => ({
          id: v4(),
          file,
          status: 'uploading',
        })),
      ],
    );

    return (
      await Promise.all(
        acceptedFiles.map((file) => uploadComposerFile({ file, threadId })),
      )
    ).filter(isDefined);
  };

  const retryUpload = async ({
    file,
    threadId,
  }: {
    file: File;
    threadId: string;
  }) => {
    updateLocalFile({ file, threadId, update: { status: 'uploading' } });

    await uploadComposerFile({ file, threadId });
  };

  return { uploadFiles, retryUpload };
};
