import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRequestCardSelectionFamilyState } from '@/ai-chat/tool-calls/states/aiChatRequestCardSelectionFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { getAiChatRequestCards } from '@/ai-chat/tool-calls/utils/getAiChatRequestCards';
import { getCurrentAiChatToolCallRequestIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatToolCallRequestIndex';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

export const useAiChatRequestCardNavigation = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const requests = useAiChatToolCallRequests();
  const pendingToolCalls = useAiChatPendingToolCalls();
  const hasQueuedToolCall = useAtomFamilySelectorValue(
    aiChatThreadHasQueuedToolCallFamilySelector,
    { threadId },
  );
  const [aiChatRequestCardSelection, setAiChatRequestCardSelection] =
    useAtomFamilyState(aiChatRequestCardSelectionFamilyState, { threadId });

  const requestCards = getAiChatRequestCards(requests);
  const currentIndex = getCurrentAiChatToolCallRequestIndex({
    toolCallRequests: requestCards,
    selectedToolCallId: aiChatRequestCardSelection.toolCallId,
    isSelectedRequestAnsweredWhenPicked:
      aiChatRequestCardSelection.isAnsweredWhenPicked,
  });

  const selectCard = (index: number) =>
    setAiChatRequestCardSelection({
      toolCallId: requestCards[index].toolCallId,
      isAnsweredWhenPicked: requestCards[index].status === 'answered',
    });

  return {
    requestCards,
    currentIndex,
    cardCount: requestCards.length,
    selectCard,
    isLastRequestOfQueuedBatch:
      hasQueuedToolCall &&
      pendingToolCalls.length === 1 &&
      requestCards[currentIndex]?.status === 'pending',
  };
};
