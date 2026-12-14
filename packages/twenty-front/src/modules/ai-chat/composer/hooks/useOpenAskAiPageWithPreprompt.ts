import { useStore } from 'jotai';
import { type AiModelTier } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { useAiChatFileUpload } from '@/ai-chat/composer/hooks/useAiChatFileUpload';
import { useApplyAiChatPreprompt } from '@/ai-chat/composer/hooks/useApplyAiChatPreprompt';
import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { type AiChatPrepromptMode } from '@/ai-chat/types/AiChatPrepromptMode';
import { useWorkspaceAiModelTiers } from '@/ai/hooks/useWorkspaceAiModelTiers';
import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { hasAiChatComposerLocalFileWithStatus } from '@/ai-chat/composer/utils/hasAiChatComposerLocalFileWithStatus';
import { aiChatRequiredThreadListenersState } from '@/ai-chat/states/aiChatRequiredThreadListenersState';
import { aiChatUserSelectedModelTierState } from '@/ai-chat/states/aiChatUserSelectedModelTierState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type AiChatModelPreselection = 'FAST' | 'SMART';

const TIER_BY_PRESELECTION: Record<AiChatModelPreselection, AiModelTier> = {
  FAST: 'fast',
  SMART: 'smart',
};

export const useOpenAskAiPageWithPreprompt = () => {
  const store = useStore();
  const { switchToNewAiChat } = useSwitchToNewAiChat();
  const { applyAiChatPreprompt } = useApplyAiChatPreprompt();
  const setAiChatUserSelectedModelTier = useSetAtomState(
    aiChatUserSelectedModelTierState,
  );
  const { chatTier } = useWorkspaceAiModelTiers();
  const { uploadFiles } = useAiChatFileUpload();

  const openAskAiPageWithPreprompt = async ({
    serializedDocument,
    mode = 'PREFILL',
    model,
    files,
    senderApplicationAccessToken,
  }: {
    serializedDocument: string;
    mode?: AiChatPrepromptMode;
    model?: AiChatModelPreselection;
    files?: File[];
    senderApplicationAccessToken?: string;
  }): Promise<string | null> => {
    const newAiChatThreadId = switchToNewAiChat();

    if (isDefined(model)) {
      const tier = TIER_BY_PRESELECTION[model];

      setAiChatUserSelectedModelTier(tier === chatTier ? null : tier);
    }

    if (!isNonEmptyArray(files)) {
      await applyAiChatPreprompt({
        threadId: newAiChatThreadId,
        serializedDocument,
        mode,
        senderApplicationAccessToken,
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
      senderApplicationAccessToken,
    });

    return newAiChatThreadId;
  };

  return { openAskAiPageWithPreprompt };
};
