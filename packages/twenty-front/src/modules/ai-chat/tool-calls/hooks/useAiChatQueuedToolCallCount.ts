import { useMemo } from 'react';

import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { isQueuedToolCallPart } from '@/ai-chat/tool-calls/utils/isQueuedToolCallPart';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useAiChatQueuedToolCallCount = (): number => {
  const { threadId } = useAiChatInstanceOrThrow();
  const aiChatThreadDisplayedMessages = useAtomFamilyStateValue(
    aiChatThreadDisplayedMessagesFamilyState,
    { threadId },
  );

  return useMemo(
    () =>
      aiChatThreadDisplayedMessages.reduce(
        (count, message) =>
          count + message.parts.filter(isQueuedToolCallPart).length,
        0,
      ),
    [aiChatThreadDisplayedMessages],
  );
};
