import { useState } from 'react';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { type AiChatToolCallRequestSelection } from '@/ai-chat/tool-calls/types/AiChatToolCallRequestSelection';
import { getCurrentAiChatToolCallRequestIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatToolCallRequestIndex';

export const useAiChatRequestSelection = (
  toolCallRequests: Pick<AiChatToolCallRequest, 'status' | 'toolCallId'>[],
) => {
  const [selection, setSelection] = useState<AiChatToolCallRequestSelection>({
    toolCallId: null,
    isAnsweredWhenPicked: false,
  });

  const selectRequest = (index: number) =>
    setSelection({
      toolCallId: toolCallRequests[index].toolCallId,
      isAnsweredWhenPicked: toolCallRequests[index].status === 'answered',
    });

  const currentIndex = getCurrentAiChatToolCallRequestIndex({
    toolCallRequests,
    selectedToolCallId: selection.toolCallId,
    isSelectedRequestAnsweredWhenPicked: selection.isAnsweredWhenPicked,
  });

  return { currentIndex, selectRequest };
};
