import { styled } from '@linaria/react';

import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { AiChatQuestionGroup } from '@/ai-chat/tool-calls/components/AiChatQuestionGroup';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatToolCallRequestCard } from '@/ai-chat/tool-calls/components/AiChatToolCallRequestCard';
import { useAiChatApprovalComposer } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalComposer';
import { useAiChatRecordApprovalNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRecordApprovalNavigation';
import { useAiChatRequestCardNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRequestCardNavigation';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

export const AiChatPendingToolCallRequests = () => {
  const { hasApprovalComposer } = useAiChatApprovalComposer();
  const recordApprovalNavigation = useAiChatRecordApprovalNavigation();
  const { requestCards, currentIndex, selectCard } =
    useAiChatRequestCardNavigation();

  if (recordApprovalNavigation.isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck
        recordApprovals={recordApprovalNavigation.recordApprovals}
        activeIndex={recordApprovalNavigation.currentIndex}
        onActiveIndexChange={recordApprovalNavigation.selectCard}
        hasApprovalComposer={hasApprovalComposer}
      />
    );
  }

  return (
    <StyledRequests>
      <AiChatApprovalStack
        shouldKeepCardsMounted
        hasApprovalComposer={hasApprovalComposer}
        isHeightLimited
        activeIndex={currentIndex}
        cards={requestCards.map(({ toolCallId, status }) => ({
          id: toolCallId,
          isPending: status === 'pending',
        }))}
        onCardSelect={selectCard}
      >
        {({ index, isCurrent, isPreview }) => {
          const { requests } = requestCards[index];

          return requests.length > 1 ? (
            <AiChatQuestionGroup questions={requests} />
          ) : (
            <AiChatToolCallRequestCard
              request={requests[0]}
              isFrontComponentActive={isCurrent || isPreview}
            />
          );
        }}
      </AiChatApprovalStack>
    </StyledRequests>
  );
};
