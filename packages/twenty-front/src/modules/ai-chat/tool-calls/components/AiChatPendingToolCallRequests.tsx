import { styled } from '@linaria/react';

import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { AiChatQuestionGroup } from '@/ai-chat/tool-calls/components/AiChatQuestionGroup';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatToolCallRequestCard } from '@/ai-chat/tool-calls/components/AiChatToolCallRequestCard';
import { useAiChatRecordApprovalNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRecordApprovalNavigation';
import { useAiChatRequestCardNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRequestCardNavigation';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

export const AiChatPendingToolCallRequests = () => {
  const recordApprovalNavigation = useAiChatRecordApprovalNavigation();
  const { requestCards, currentIndex, selectCard } =
    useAiChatRequestCardNavigation();

  if (recordApprovalNavigation.isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck
        recordApprovals={recordApprovalNavigation.recordApprovals}
        activeIndex={recordApprovalNavigation.currentIndex}
        onActiveIndexChange={recordApprovalNavigation.selectCard}
      />
    );
  }

  return (
    <StyledRequests>
      <AiChatApprovalStack
        isHeightLimited
        activeIndex={currentIndex}
        cards={requestCards.map(({ status }) => ({
          isPending: status === 'pending',
        }))}
        onCardSelect={selectCard}
      >
        {requestCards.map((card, index) => (
          <div key={card.toolCallId} hidden={index !== currentIndex}>
            {card.requests.length > 1 ? (
              <AiChatQuestionGroup questions={card.requests} />
            ) : (
              <AiChatToolCallRequestCard
                request={card.requests[0]}
                isFrontComponentActive={index === currentIndex}
              />
            )}
          </div>
        ))}
      </AiChatApprovalStack>
    </StyledRequests>
  );
};
