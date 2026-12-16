import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactElement } from 'react';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { CountPager } from 'twenty-ui/components/navigation';

import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { useAiChatRequestSelection } from '@/ai-chat/tool-calls/hooks/useAiChatRequestSelection';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { type AiChatRequestCard } from '@/ai-chat/tool-calls/types/AiChatRequestCard';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

type RequestCardProps = {
  request: AiChatToolCallRequest;
  questionPager?: ReactElement;
  isFrontComponentActive: boolean;
};

const RequestCard = memo(
  ({ request, questionPager, isFrontComponentActive }: RequestCardProps) => {
    if (request.status === 'pending') {
      return (
        <AiChatAskCard
          pendingToolCall={request.pendingToolCall}
          questionPager={questionPager}
          isActive={isFrontComponentActive}
        />
      );
    }

    return (
      <ApprovalCard contentVariant="plain" actions={questionPager}>
        <AiChatPausingToolStatusRenderer
          toolPart={request.toolPart}
          isStreaming={false}
        />
      </ApprovalCard>
    );
  },
);

type QuestionGroupProps = {
  questions: AiChatToolCallRequest[];
};

const QuestionGroup = memo(({ questions }: QuestionGroupProps) => {
  const { t } = useLingui();
  const { currentIndex, selectRequest } = useAiChatRequestSelection(questions);

  const pager = (
    <CountPager
      aria-label={t`Question navigation`}
      index={currentIndex}
      count={questions.length}
      onIndexChange={selectRequest}
      positionText={`${currentIndex + 1}/${questions.length}`}
      previousLabel={t`Previous question`}
      nextLabel={t`Next question`}
    />
  );

  return (
    <>
      {questions.map((question, index) => (
        <div key={question.toolCallId} hidden={index !== currentIndex}>
          <RequestCard
            request={question}
            questionPager={index === currentIndex ? pager : undefined}
            isFrontComponentActive={false}
          />
        </div>
      ))}
    </>
  );
});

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
              <QuestionGroup questions={card.requests} />
            ) : (
              <RequestCard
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
