import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactElement, useMemo } from 'react';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { CountPager } from 'twenty-ui/components/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatApprovalPager } from '@/ai-chat/tool-calls/components/AiChatApprovalPager';
import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { useAiChatApprovalPager } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalPager';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { useAiChatRequestSelection } from '@/ai-chat/tool-calls/hooks/useAiChatRequestSelection';
import { getAiChatRequestCards } from '@/ai-chat/tool-calls/utils/getAiChatRequestCards';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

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

export const AiChatPendingToolCallRequests = () => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const requests = useAiChatToolCallRequests();
  const cards = useMemo(() => getAiChatRequestCards(requests), [requests]);
  const pendingToolCalls = useAiChatPendingToolCalls();
  const { currentIndex, selectRequest } = useAiChatRequestSelection(cards);
  const { pagerProps } = useAiChatApprovalPager();

  const aiChatRecordApprovalAnsweringToolCallIds = useAtomFamilyStateValue(
    aiChatRecordApprovalAnsweringToolCallIdsFamilyState,
    { threadId },
  );
  const hasQueuedToolCall = useAtomFamilySelectorValue(
    aiChatThreadHasQueuedToolCallFamilySelector,
    { threadId },
  );

  if (
    isReviewingAiChatRecordApprovals({
      pendingToolCalls,
      recordApprovalAnsweringToolCallIds:
        aiChatRecordApprovalAnsweringToolCallIds,
    })
  ) {
    return (
      <AiChatRecordApprovalDeck
        recordApprovals={pendingToolCalls.filter(isAiChatPendingRecordApproval)}
      />
    );
  }

  const requestCount = cards.length;
  const requestNumber = currentIndex + 1;

  const hasSeveralRequests = requestCount > 1;
  const isLastRequestOfQueuedBatch =
    hasQueuedToolCall &&
    pendingToolCalls.length === 1 &&
    cards[currentIndex].status === 'pending';

  const batchHint = isLastRequestOfQueuedBatch
    ? t`Approved requests run once this one is answered`
    : t`Nothing runs until every request is answered`;
  const pager = hasSeveralRequests ? (
    <Tooltip content={batchHint} delay={TooltipDelay.shortDelay} side="top">
      <CountPager
        isCompact
        isFocusableAtBoundary={pagerProps.isFocusableAtBoundary}
        orientation={pagerProps.orientation}
        aria-label={t`Requests`}
        index={currentIndex}
        count={requestCount}
        onIndexChange={selectRequest}
        positionText={`${requestNumber}/${requestCount}`}
        previousLabel={t`Previous request`}
        nextLabel={t`Next request`}
      />
    </Tooltip>
  ) : null;

  return (
    <StyledRequests>
      <AiChatApprovalStack
        activeCardId={cards[currentIndex]?.toolCallId}
        cardCount={requestCount}
      >
        {cards.map((card, index) => (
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
      <AiChatApprovalPager>{pager}</AiChatApprovalPager>
    </StyledRequests>
  );
};
