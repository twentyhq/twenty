import { useMemo, useState } from 'react';

import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatRequestSelection } from '@/ai-chat/tool-calls/hooks/useAiChatRequestSelection';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { type AiChatPendingRequestNavigation } from '@/ai-chat/tool-calls/types/AiChatPendingRequestNavigation';
import { type AiChatRecordApprovalCardSelection } from '@/ai-chat/tool-calls/types/AiChatRecordApprovalCardSelection';
import { getAiChatRecordApprovalGroupId } from '@/ai-chat/tool-calls/utils/getAiChatRecordApprovalGroupId';
import { getAiChatRequestCards } from '@/ai-chat/tool-calls/utils/getAiChatRequestCards';
import { getCurrentAiChatRecordApprovalCardIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatRecordApprovalCardIndex';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useAiChatPendingRequestNavigation =
  (): AiChatPendingRequestNavigation => {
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
    const [recordApprovalCardSelection, setRecordApprovalCardSelection] =
      useState<AiChatRecordApprovalCardSelection>({
        index: 0,
        pendingToolCallIdsWhenPicked: [],
      });

    const recordApprovals = pendingToolCalls.filter(
      isAiChatPendingRecordApproval,
    );
    const isReviewingRecordApprovals = isReviewingAiChatRecordApprovals({
      pendingToolCalls,
      recordApprovalAnsweringToolCallIds:
        aiChatRecordApprovalAnsweringToolCallIds,
    });
    const recordApprovalToolCallIds = recordApprovals.map(
      ({ toolCallId }) => toolCallId,
    );
    const recordApprovalCardCount = new Set(
      recordApprovals.map(getAiChatRecordApprovalGroupId),
    ).size;
    const recordApprovalCardIndex = getCurrentAiChatRecordApprovalCardIndex({
      selection: recordApprovalCardSelection,
      pendingToolCallIds: recordApprovalToolCallIds,
      cardCount: recordApprovalCardCount,
    });
    const { currentIndex: requestCardIndex, selectRequest } =
      useAiChatRequestSelection(requestCards);

    const selectRecordApprovalCard = (index: number) =>
      setRecordApprovalCardSelection({
        index,
        pendingToolCallIdsWhenPicked: recordApprovalToolCallIds,
      });

    return {
      isReviewingRecordApprovals,
      recordApprovals,
      requestCards,
      currentIndex: isReviewingRecordApprovals
        ? recordApprovalCardIndex
        : requestCardIndex,
      cardCount: isReviewingRecordApprovals
        ? recordApprovalCardCount
        : requestCards.length,
      selectCard: isReviewingRecordApprovals
        ? selectRecordApprovalCard
        : selectRequest,
      isAnsweringRecordApprovals: recordApprovals.some(({ toolCallId }) =>
        aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
      ),
      isLastRequestOfQueuedBatch:
        hasQueuedToolCall &&
        pendingToolCalls.length === 1 &&
        (isReviewingRecordApprovals ||
          requestCards[requestCardIndex]?.status === 'pending'),
    };
  };
