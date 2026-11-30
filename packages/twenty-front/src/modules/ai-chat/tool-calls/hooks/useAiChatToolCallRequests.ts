import { useMemo } from 'react';

import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { getAiChatToolCallRequests } from '@/ai-chat/tool-calls/utils/getAiChatToolCallRequests';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useAiChatToolCallRequests = (): AiChatToolCallRequest[] => {
  const { threadId } = useAiChatInstanceOrThrow();
  const aiChatThreadDisplayedMessages = useAtomFamilyStateValue(
    aiChatThreadDisplayedMessagesFamilyState,
    { threadId },
  );
  const aiChatThreadIsStreaming = useAtomFamilySelectorValue(
    aiChatThreadIsStreamingFamilySelector,
    { threadId },
  );

  return useMemo(
    () =>
      aiChatThreadIsStreaming
        ? []
        : aiChatThreadDisplayedMessages.flatMap((message) =>
            getAiChatToolCallRequests(message.parts),
          ),
    [aiChatThreadDisplayedMessages, aiChatThreadIsStreaming],
  );
};
