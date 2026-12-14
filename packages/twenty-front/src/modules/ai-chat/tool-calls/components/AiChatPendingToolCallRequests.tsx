import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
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
import { getCurrentAiChatToolCallRequestIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatToolCallRequestIndex';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

type RequestSelection = {
  toolCallId: string | null;
  isAnsweredWhenPicked: boolean;
};

export const AiChatPendingToolCallRequests = () => {
  const { t } = useLingui();
  const { pagerProps } = useAiChatApprovalPager();
  const { threadId } = useAiChatInstanceOrThrow();
  const toolCallRequests = useAiChatToolCallRequests();
  const pendingToolCalls = useAiChatPendingToolCalls();
  const [selection, setSelection] = useState<RequestSelection>({
    toolCallId: null,
    isAnsweredWhenPicked: false,
  });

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

  const currentIndex = getCurrentAiChatToolCallRequestIndex({
    toolCallRequests,
    selectedToolCallId: selection.toolCallId,
    isSelectedRequestAnsweredWhenPicked: selection.isAnsweredWhenPicked,
  });
  const requestCount = toolCallRequests.length;
  const requestNumber = currentIndex + 1;

  const selectRequest = (index: number) =>
    setSelection({
      toolCallId: toolCallRequests[index].toolCallId,
      isAnsweredWhenPicked: toolCallRequests[index].status === 'answered',
    });

  const hasSeveralRequests = requestCount > 1;
  const isLastRequestOfQueuedBatch =
    hasQueuedToolCall &&
    pendingToolCalls.length === 1 &&
    toolCallRequests[currentIndex].status === 'pending';

  const batchHint = isLastRequestOfQueuedBatch
    ? t`Approved requests run once this one is answered`
    : t`Nothing runs until every request is answered`;
  const currentRequest = toolCallRequests[currentIndex];
  const isQuestion =
    currentRequest?.status === 'pending' &&
    currentRequest.pendingToolCall.kind !== 'toolCallApproval';
  const pager = hasSeveralRequests ? (
    <Tooltip content={batchHint} delay={TooltipDelay.shortDelay} side="top">
      <CountPager
        isCompact={pagerProps.isCompact}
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
        activeCardId={toolCallRequests[currentIndex]?.toolCallId}
        cardCount={requestCount}
      >
        {toolCallRequests.map((toolCallRequest, index) => {
          const isCurrent = index === currentIndex;
          const currentPager = isCurrent && isQuestion ? pager : null;

          return (
            <div key={toolCallRequest.toolCallId} hidden={!isCurrent}>
              <AiChatToolCallRequestStackContext.Provider
                value={{ pager: currentPager }}
              >
                {toolCallRequest.status === 'pending' ? (
                  <AiChatAskCard
                    pendingToolCall={toolCallRequest.pendingToolCall}
                    isActive={isCurrent}
                  />
                ) : (
                  <ApprovalCard contentVariant="plain">
                    <AiChatPausingToolStatusRenderer
                      toolPart={toolCallRequest.toolPart}
                      isStreaming={false}
                    />
                  </ApprovalCard>
                )}
              </AiChatToolCallRequestStackContext.Provider>
            </div>
          );
        })}
      </AiChatApprovalStack>
      {!isQuestion && <AiChatApprovalPager>{pager}</AiChatApprovalPager>}
    </StyledRequests>
  );
};
