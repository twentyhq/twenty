import { styled } from '@linaria/react';

import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { AiChatQuestionGroup } from '@/ai-chat/tool-calls/components/AiChatQuestionGroup';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatToolCallRequestCard } from '@/ai-chat/tool-calls/components/AiChatToolCallRequestCard';
import { useAiChatRecordApprovalNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRecordApprovalNavigation';
import { useAiChatRequestCardNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRequestCardNavigation';
import { getAiChatApprovalBackCardCount } from '@/ai-chat/tool-calls/utils/getAiChatApprovalBackCardCount';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

export const AiChatPendingToolCallRequests = () => {
  const recordApprovalNavigation = useAiChatRecordApprovalNavigation();
  const { requestCards, currentIndex } = useAiChatRequestCardNavigation();

  if (recordApprovalNavigation.isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck
        recordApprovals={recordApprovalNavigation.recordApprovals}
        activeIndex={recordApprovalNavigation.currentIndex}
      />
    );
  }

  return (
    <StyledRequests>
      <AiChatApprovalStack
        backCardCount={getAiChatApprovalBackCardCount({
          activeIndex: currentIndex,
          cards: requestCards,
        })}
        isHeightLimited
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
