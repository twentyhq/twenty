import { styled } from '@linaria/react';

import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { AiChatQuestionGroup } from '@/ai-chat/tool-calls/components/AiChatQuestionGroup';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatToolCallRequestCard } from '@/ai-chat/tool-calls/components/AiChatToolCallRequestCard';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { type AiChatRequestCard } from '@/ai-chat/tool-calls/types/AiChatRequestCard';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

type AiChatPendingToolCallRequestsProps = {
  isReviewingRecordApprovals: boolean;
  recordApprovals: AiChatPendingRecordApproval[];
  requestCards: AiChatRequestCard[];
  currentIndex: number;
};

export const AiChatPendingToolCallRequests = ({
  isReviewingRecordApprovals,
  recordApprovals,
  requestCards,
  currentIndex,
}: AiChatPendingToolCallRequestsProps) => {
  if (isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck
        recordApprovals={recordApprovals}
        activeIndex={currentIndex}
      />
    );
  }

  return (
    <StyledRequests>
      <AiChatApprovalStack cardCount={requestCards.length} isHeightLimited>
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
