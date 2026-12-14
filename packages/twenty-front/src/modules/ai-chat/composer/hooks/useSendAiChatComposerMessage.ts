import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';

import { useAiChat } from '@/ai-chat/composer/hooks/useAiChat';
import { AiChatIsRuntimeMountedContext } from '@/ai-chat/contexts/AiChatIsRuntimeMountedContext';
import { dictationEngineComponentState } from '@/ai-chat/dictation/states/dictationEngineComponentState';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useIsAiChatRuntimeEnabled } from '@/ai-chat/hooks/useIsAiChatRuntimeEnabled';

export const useSendAiChatComposerMessage = () => {
  const store = useStore();
  const { instanceId } = useAiChatInstanceOrThrow();
  const isAiChatRuntimeMounted = useContext(AiChatIsRuntimeMountedContext);
  const isAiChatRuntimeEnabled = useIsAiChatRuntimeEnabled();
  const { handleSendMessage } = useAiChat();

  const sendAiChatComposerMessage = useCallback(() => {
    if (!isAiChatRuntimeMounted || !isAiChatRuntimeEnabled) {
      return;
    }

    store
      .get(dictationEngineComponentState.atomFamily({ instanceId }))
      ?.cancel();

    void handleSendMessage();
  }, [
    handleSendMessage,
    instanceId,
    isAiChatRuntimeEnabled,
    isAiChatRuntimeMounted,
    store,
  ]);

  return { sendAiChatComposerMessage };
};
