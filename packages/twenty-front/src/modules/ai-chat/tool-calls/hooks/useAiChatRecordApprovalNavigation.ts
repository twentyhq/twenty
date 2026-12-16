import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatRecordApprovalCardSelectionFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalCardSelectionFamilyState';
import { getAiChatRecordApprovalGroupId } from '@/ai-chat/tool-calls/utils/getAiChatRecordApprovalGroupId';
import { getCurrentAiChatRecordApprovalCardIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatRecordApprovalCardIndex';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

export const useAiChatRecordApprovalNavigation = () => {
  const { threadId } = useAiChatInstanceOrThrow();
  const pendingToolCalls = useAiChatPendingToolCalls();
  const aiChatRecordApprovalAnsweringToolCallIds = useAtomFamilyStateValue(
    aiChatRecordApprovalAnsweringToolCallIdsFamilyState,
    { threadId },
  );
  const [
    aiChatRecordApprovalCardSelection,
    setAiChatRecordApprovalCardSelection,
  ] = useAtomFamilyState(aiChatRecordApprovalCardSelectionFamilyState, {
    threadId,
  });

  const recordApprovals = pendingToolCalls.filter(
    isAiChatPendingRecordApproval,
  );
  const recordApprovalToolCallIds = recordApprovals.map(
    ({ toolCallId }) => toolCallId,
  );
  const cardCount = new Set(recordApprovals.map(getAiChatRecordApprovalGroupId))
    .size;

  const selectCard = (index: number) =>
    setAiChatRecordApprovalCardSelection({
      index,
      pendingToolCallIdsWhenPicked: recordApprovalToolCallIds,
    });

  return {
    isReviewingRecordApprovals: isReviewingAiChatRecordApprovals({
      pendingToolCalls,
      recordApprovalAnsweringToolCallIds:
        aiChatRecordApprovalAnsweringToolCallIds,
    }),
    recordApprovals,
    currentIndex: getCurrentAiChatRecordApprovalCardIndex({
      selection: aiChatRecordApprovalCardSelection,
      pendingToolCallIds: recordApprovalToolCallIds,
      cardCount,
    }),
    cardCount,
    selectCard,
    isAnsweringRecordApprovals: recordApprovals.some(({ toolCallId }) =>
      aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
    ),
  };
};
