import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { CountPager } from 'twenty-ui/components/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAnsweredToolCallRequest } from '@/ai-chat/tool-calls/components/AiChatAnsweredToolCallRequest';
import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { StyledAiChatAskCard } from '@/ai-chat/tool-calls/components/StyledAiChatAskCard';
import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { useAiChatToolCallRequests } from '@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadHasQueuedToolCallFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadHasQueuedToolCallFamilySelector';
import { getCurrentAiChatToolCallRequestIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatToolCallRequestIndex';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const StyledRequests = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

const StyledStepper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: 0 ${themeCssVariables.spacing[1]};
`;

const StyledBatchHint = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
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

  const pendingRecordApprovals = pendingToolCalls.filter(
    isAiChatPendingRecordApproval,
  );
  const isAnsweredByRecordApprovalDeck = toolCallRequests.every(
    ({ status, toolCallId }) =>
      status === 'pending' ||
      aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
  );
  const isReviewingRecordApprovals =
    pendingRecordApprovals.length === pendingToolCalls.length &&
    isAnsweredByRecordApprovalDeck &&
    (pendingToolCalls.length > 1 ||
      aiChatRecordApprovalAnsweringToolCallIds.includes(
        pendingToolCalls[0].toolCallId,
      ));

  if (isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck recordApprovals={pendingRecordApprovals} />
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

  return (
    <StyledRequests>
      {hasSeveralRequests && (
        <StyledStepper>
          <CountPager
            aria-label={t`Pending requests`}
            index={currentIndex}
            count={requestCount}
            onIndexChange={selectRequest}
            positionText={t`Request ${requestNumber} of ${requestCount}`}
            positionPlacement="start"
            previousLabel={t`Previous request`}
            nextLabel={t`Next request`}
          />
          <StyledBatchHint>
            {isLastRequestOfQueuedBatch
              ? t`Approved requests run once this one is answered`
              : t`Nothing runs until every request is answered`}
          </StyledBatchHint>
        </StyledStepper>
      )}
      {toolCallRequests.map((toolCallRequest, index) => (
        <div key={toolCallRequest.toolCallId} hidden={index !== currentIndex}>
          {toolCallRequest.status === 'pending' ? (
            <AiChatAskCard
              pendingToolCall={toolCallRequest.pendingToolCall}
              isActive={index === currentIndex}
            />
          ) : (
            <StyledAiChatAskCard isPadded data-blocking-tool-card>
              <AiChatAnsweredToolCallRequest
                toolPart={toolCallRequest.toolPart}
              />
            </StyledAiChatAskCard>
          )}
        </div>
      ))}
    </StyledRequests>
  );
};
