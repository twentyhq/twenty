import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatRequestSelection } from '@/ai-chat/tool-calls/hooks/useAiChatRequestSelection';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { getAiChatRequestCards } from '@/ai-chat/tool-calls/utils/getAiChatRequestCards';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useAiChatRequestCardNavigation = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const requests = useAiChatToolCallRequests();
  const pendingToolCalls = useAiChatPendingToolCalls();
  const hasQueuedToolCall = useAtomFamilySelectorValue(
    aiChatThreadHasQueuedToolCallFamilySelector,
    { threadId },
  );

  const requestCards = getAiChatRequestCards(requests);
  const { currentIndex, selectRequest } =
    useAiChatRequestSelection(requestCards);

  return {
    requestCards,
    currentIndex,
    cardCount: requestCards.length,
    selectCard: selectRequest,
    isLastRequestOfQueuedBatch:
      hasQueuedToolCall &&
      pendingToolCalls.length === 1 &&
      requestCards[currentIndex]?.status === 'pending',
  };
};
