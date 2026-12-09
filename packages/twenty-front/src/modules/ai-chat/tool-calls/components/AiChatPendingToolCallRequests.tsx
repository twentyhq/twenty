import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  ApprovalCard,
  type ApprovalCardPager,
  ApprovalCardPagerProvider,
} from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { AiChatToolCallRequestPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestPagerContext';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { getCurrentAiChatToolCallRequestIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatToolCallRequestIndex';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const StyledRequests = styled.div`
  --requests-radius: calc(
    ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]}
  );
  background: ${themeCssVariables.background.primary};
  border-radius: var(--requests-radius) var(--requests-radius)
    var(--dock-bottom-radius, var(--requests-radius))
    var(--dock-bottom-radius, var(--requests-radius));
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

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

  const pager: ApprovalCardPager | null = hasSeveralRequests
    ? {
        'aria-label': t`Requests`,
        index: currentIndex,
        count: requestCount,
        onIndexChange: selectRequest,
        positionText: `${requestNumber}/${requestCount}`,
        previousLabel: t`Previous request`,
        nextLabel: t`Next request`,
        tooltip: isLastRequestOfQueuedBatch
          ? t`Approved requests run once this one is answered`
          : t`Nothing runs until every request is answered`,
      }
    : null;

  return (
    <StyledRequests>
      {toolCallRequests.map((toolCallRequest, index) => {
        const isCurrentRequest = index === currentIndex;
        const requestPager = isCurrentRequest ? pager : null;

        return (
          <div key={toolCallRequest.toolCallId} hidden={!isCurrentRequest}>
            <AiChatToolCallRequestPagerContext.Provider value={requestPager}>
              <ApprovalCardPagerProvider pager={requestPager}>
                {toolCallRequest.status === 'pending' ? (
                  <AiChatAskCard
                    pendingToolCall={toolCallRequest.pendingToolCall}
                    isActive={isCurrentRequest}
                  />
                ) : (
                  <ApprovalCard contentVariant="plain">
                    <AiChatPausingToolStatusRenderer
                      toolPart={toolCallRequest.toolPart}
                      isStreaming={false}
                    />
                  </ApprovalCard>
                )}
              </ApprovalCardPagerProvider>
            </AiChatToolCallRequestPagerContext.Provider>
          </div>
        );
      })}
    </StyledRequests>
  );
};
