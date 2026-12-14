import { useMemo } from 'react';

import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatRequestSelection } from '@/ai-chat/tool-calls/hooks/useAiChatRequestSelection';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { getAiChatRecordApprovalGroupId } from '@/ai-chat/tool-calls/utils/getAiChatRecordApprovalGroupId';
import { getAiChatRequestCards } from '@/ai-chat/tool-calls/utils/getAiChatRequestCards';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useAiChatPendingRequestNavigation = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const requests = useAiChatToolCallRequests();
  const requestCards = useMemo(
    () => getAiChatRequestCards(requests),
    [requests],
  );
  const pendingToolCalls = useAiChatPendingToolCalls();
  const aiChatRecordApprovalAnsweringToolCallIds = useAtomFamilyStateValue(
    aiChatRecordApprovalAnsweringToolCallIdsFamilyState,
    { threadId },
  );
  const hasQueuedToolCall = useAtomFamilySelectorValue(
    aiChatThreadHasQueuedToolCallFamilySelector,
    { threadId },
  );

  const recordApprovals = pendingToolCalls.filter(
    isAiChatPendingRecordApproval,
  );
  const isReviewingRecordApprovals = isReviewingAiChatRecordApprovals({
    pendingToolCalls,
    recordApprovalAnsweringToolCallIds:
      aiChatRecordApprovalAnsweringToolCallIds,
  });
  // One card per record group, keyed by its first tool call so a later batch opens on its oldest card.
  const recordCards = recordApprovals
    .filter(
      (recordApproval, index) =>
        recordApprovals.findIndex(
          (otherRecordApproval) =>
            getAiChatRecordApprovalGroupId(otherRecordApproval) ===
            getAiChatRecordApprovalGroupId(recordApproval),
        ) === index,
    )
    .map(({ toolCallId }) => ({ toolCallId, status: 'pending' as const }));
  const cards = isReviewingRecordApprovals ? recordCards : requestCards;
  const { currentIndex, selectRequest } = useAiChatRequestSelection(cards);

  return {
    isReviewingRecordApprovals,
    recordApprovals,
    requestCards,
    currentIndex,
    cardCount: cards.length,
    selectCard: selectRequest,
    isAnsweringRecordApprovals: recordApprovals.some(({ toolCallId }) =>
      aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
    ),
    isLastRequestOfQueuedBatch:
      hasQueuedToolCall &&
      pendingToolCalls.length === 1 &&
      cards[currentIndex]?.status === 'pending',
  };
};
