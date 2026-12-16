import { useStore } from 'jotai';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useAiChatFileUpload } from '@/ai-chat/composer/hooks/useAiChatFileUpload';
import { useApplyAiChatModelPreselection } from '@/ai-chat/composer/hooks/useApplyAiChatModelPreselection';
import { useApplyAiChatPreprompt } from '@/ai-chat/composer/hooks/useApplyAiChatPreprompt';
import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { type AiChatModelPreselection } from '@/ai-chat/types/AiChatModelPreselection';
import { type AiChatPrepromptMode } from '@/ai-chat/types/AiChatPrepromptMode';
import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { hasAiChatComposerLocalFileWithStatus } from '@/ai-chat/composer/utils/hasAiChatComposerLocalFileWithStatus';
import { aiChatRequiredThreadListenersState } from '@/ai-chat/states/aiChatRequiredThreadListenersState';

export const useOpenAskAiPageWithPreprompt = () => {
  const store = useStore();
  const { switchToNewAiChat } = useSwitchToNewAiChat();
  const { applyAiChatPreprompt } = useApplyAiChatPreprompt();
  const { applyAiChatModelPreselection } = useApplyAiChatModelPreselection();
  const { uploadFiles } = useAiChatFileUpload();

  const openAskAiPageWithPreprompt = async ({
    serializedDocument,
    mode = 'PREFILL',
    model,
    files,
  }: {
    serializedDocument: string;
    mode?: AiChatPrepromptMode;
    model?: AiChatModelPreselection;
    files?: File[];
  }): Promise<string | null> => {
    const newAiChatThreadId = switchToNewAiChat();

    applyAiChatModelPreselection(model);

    if (!isNonEmptyArray(files)) {
      await applyAiChatPreprompt({
        threadId: newAiChatThreadId,
        serializedDocument,
        mode,
      });

      return newAiChatThreadId;
    }

    const uploadedFiles = await uploadFiles({
      files,
      threadId: newAiChatThreadId,
    });

    const isNewChatStillOpen = Object.values(
      store.get(aiChatRequiredThreadListenersState.atom),
    ).includes(newAiChatThreadId);

    if (!isNewChatStillOpen) {
      store.set(
        aiChatComposerAttachmentsFamilyState.atomFamily({
          threadId: newAiChatThreadId,
        }),
        (previousUploadedFiles) =>
          previousUploadedFiles.filter(
            (uploadedFile) => !uploadedFiles.includes(uploadedFile),
          ),
      );
      store.set(
        aiChatComposerLocalFilesFamilyState.atomFamily({
          threadId: newAiChatThreadId,
        }),
        (previousLocalFiles) =>
          previousLocalFiles.filter(
            (localFile) => !files.includes(localFile.file),
          ),
      );

      return null;
    }

    const hasFailedUpload = hasAiChatComposerLocalFileWithStatus({
      store,
      threadId: newAiChatThreadId,
      status: 'failed',
    });

    await applyAiChatPreprompt({
      threadId: newAiChatThreadId,
      serializedDocument,
      mode:
        isNonEmptyArray(uploadedFiles) && !hasFailedUpload ? mode : 'PREFILL',
    });

    return newAiChatThreadId;
  };

  return { openAskAiPageWithPreprompt };
};
