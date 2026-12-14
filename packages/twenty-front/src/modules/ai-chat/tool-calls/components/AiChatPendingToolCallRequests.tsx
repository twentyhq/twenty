import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactElement, useState } from 'react';
import { isFrontComponentProposedToolCall } from 'twenty-shared/ai';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { CountPager } from 'twenty-ui/components/navigation';
import { Tooltip } from 'twenty-ui/primitives/surfaces';

import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatApprovalStack } from '@/ai-chat/tool-calls/components/AiChatApprovalStack';
import { useAiChatApprovalPager } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalPager';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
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

type RequestCardProps = {
  request: AiChatToolCallRequest;
  pager: ReactElement | null;
  isFrontComponentActive: boolean;
};

// Inactive cards stay mounted for their drafts, but shouldn't re-render on every drag.
const RequestCard = memo(
  ({ request, pager, isFrontComponentActive }: RequestCardProps) => (
    <AiChatToolCallRequestStackContext.Provider value={{ pager }}>
      {request.status === 'pending' ? (
        <AiChatAskCard
          pendingToolCall={request.pendingToolCall}
          isActive={isFrontComponentActive}
        />
      ) : (
        <ApprovalCard contentVariant="plain" actions={pager}>
          <AiChatPausingToolStatusRenderer
            toolPart={request.toolPart}
            isStreaming={false}
          />
        </ApprovalCard>
      )}
    </AiChatToolCallRequestStackContext.Provider>
  ),
);

type RequestSelection = {
  toolCallId: string | null;
  isAnsweredWhenPicked: boolean;
};

export const AiChatPendingToolCallRequests = () => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const toolCallRequests = useAiChatToolCallRequests();
  const pendingToolCalls = useAiChatPendingToolCalls();
  const [selection, setSelection] = useState<RequestSelection>({
    toolCallId: null,
    isAnsweredWhenPicked: false,
  });

  const selectRequest = (index: number) =>
    setSelection({
      toolCallId: toolCallRequests[index].toolCallId,
      isAnsweredWhenPicked: toolCallRequests[index].status === 'answered',
    });

  const currentIndex = getCurrentAiChatToolCallRequestIndex({
    toolCallRequests,
    selectedToolCallId: selection.toolCallId,
    isSelectedRequestAnsweredWhenPicked: selection.isAnsweredWhenPicked,
  });
  const { pagerProps, placePager, leavingCardId, clearLeavingCard } =
    useAiChatApprovalPager(
      selectRequest,
      toolCallRequests[currentIndex]?.toolCallId,
    );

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

  const requestCount = toolCallRequests.length;
  const requestNumber = currentIndex + 1;

  const hasSeveralRequests = requestCount > 1;
  const isLastRequestOfQueuedBatch =
    hasQueuedToolCall &&
    pendingToolCalls.length === 1 &&
    toolCallRequests[currentIndex].status === 'pending';

  const batchHint = isLastRequestOfQueuedBatch
    ? t`Approved requests run once this one is answered`
    : t`Nothing runs until every request is answered`;
  const { inlinePager, composerPortal } = placePager(
    hasSeveralRequests ? (
      <Tooltip content={batchHint} delay={TooltipDelay.shortDelay} side="top">
        <CountPager
          isCompact={pagerProps.isCompact}
          isFocusableAtBoundary={pagerProps.isFocusableAtBoundary}
          orientation={pagerProps.orientation}
          aria-label={t`Requests`}
          index={currentIndex}
          count={requestCount}
          onIndexChange={pagerProps.onIndexChange}
          positionText={`${requestNumber}/${requestCount}`}
          previousLabel={t`Previous request`}
          nextLabel={t`Next request`}
        />
      </Tooltip>
    ) : null,
  );

  return (
    <StyledRequests>
      {composerPortal}
      <AiChatApprovalStack
        leavingCardId={leavingCardId}
        onLeaveComplete={clearLeavingCard}
        keepCardsMounted
        activeIndex={currentIndex}
        cards={toolCallRequests}
        onIndexChange={pagerProps.onIndexChange}
        onDragSelect={selectRequest}
      >
        {(index, isCurrent, isPreview) => {
          const request = toolCallRequests[index];
          const isFrontComponent =
            request.status === 'pending' &&
            request.pendingToolCall.kind === 'toolCallApproval' &&
            isFrontComponentProposedToolCall(request.pendingToolCall.proposal);

          return (
            <RequestCard
              request={request}
              pager={isCurrent ? inlinePager : null}
              isFrontComponentActive={
                isFrontComponent && (isCurrent || isPreview)
              }
            />
          );
        }}
      </AiChatApprovalStack>
    </StyledRequests>
  );
};
