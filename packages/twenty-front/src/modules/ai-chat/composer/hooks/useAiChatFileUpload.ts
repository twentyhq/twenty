import { aiChatComposerUploadingFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerUploadingFilesFamilyState';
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

import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';
import { FileFolder } from '~/generated-metadata/graphql';

export const useAiChatFileUpload = () => {
  const { uploadFile } = useDirectFileUpload();
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const store = useStore();

  const setLocalFileUploadFailed = ({
    file,
    threadId,
    hasUploadFailed,
  }: {
    file: File;
    threadId: string;
    hasUploadFailed: boolean;
  }) =>
    store.set(
      aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }),
      (previousLocalFiles) =>
        previousLocalFiles.map((localFile) =>
          localFile.file === file
            ? { ...localFile, hasUploadFailed }
            : localFile,
        ),
    );

  const uploadComposerFile = async ({
    file,
    threadId,
  }: {
    file: File;
    threadId: string;
  }): Promise<AiChatFileUIPart | null> => {
    const uploadingFilesAtom =
      aiChatComposerUploadingFilesFamilyState.atomFamily({
        threadId,
      });
    const abortController = new AbortController();
    const unsubscribeFromUploadingFiles = store.sub(uploadingFilesAtom, () => {
      if (!store.get(uploadingFilesAtom).includes(file)) {
        abortController.abort();
      }
    });

    try {
      const uploadedFile = await uploadFile(file, {
        fileFolder: FileFolder.AgentChat,
        signal: abortController.signal,
      });

      if (!store.get(uploadingFilesAtom).includes(file)) {
        return null;
      }

      const attachment: AiChatFileUIPart = {
        filename: file.name,
        mediaType: file.type,
        url: uploadedFile.url,
        fileId: uploadedFile.id,
        type: 'file',
      };

      store.set(
        aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }),
        (previousLocalFiles) =>
          previousLocalFiles.map((localFile) =>
            localFile.file === file
              ? { ...localFile, fileId: uploadedFile.id }
              : localFile,
          ),
      );
      store.set(
        aiChatComposerAttachmentsFamilyState.atomFamily({ threadId }),
        (previousUploadedFiles) => [...previousUploadedFiles, attachment],
      );

      return attachment;
    } catch {
      if (!abortController.signal.aborted) {
        setLocalFileUploadFailed({ file, threadId, hasUploadFailed: true });
      }

      return null;
    } finally {
      unsubscribeFromUploadingFiles();
      store.set(uploadingFilesAtom, (previousUploadingFiles) =>
        previousUploadingFiles.filter((selectedFile) => selectedFile !== file),
      );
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
      aiChatComposerUploadingFilesFamilyState.atomFamily({ threadId }),
      (previousUploadingFiles) => [...previousUploadingFiles, ...acceptedFiles],
    );
    store.set(
      aiChatComposerLocalFilesFamilyState.atomFamily({ threadId }),
      (previousLocalFiles) => [
        ...previousLocalFiles,
        ...acceptedFiles.map((file) => ({
          id: v4(),
          file,
          hasUploadFailed: false,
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
    setLocalFileUploadFailed({ file, threadId, hasUploadFailed: false });
    store.set(
      aiChatComposerUploadingFilesFamilyState.atomFamily({ threadId }),
      (previousUploadingFiles) => [...previousUploadingFiles, file],
    );

    await uploadComposerFile({ file, threadId });
  };

  return { uploadFiles, retryUpload };
};
