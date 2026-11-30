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
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadQueuedToolCallCountFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadQueuedToolCallCountFamilySelector';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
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

type AiChatPendingToolCallRequestsProps = {
  toolCallRequests: AiChatToolCallRequest[];
};

type RequestSelection = {
  threadId: string | null;
  toolCallId: string | null;
  isAnsweredWhenPicked: boolean;
};

export const AiChatPendingToolCallRequests = ({
  toolCallRequests,
}: AiChatPendingToolCallRequestsProps) => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const [selection, setSelection] = useState<RequestSelection>({
    threadId: null,
    toolCallId: null,
    isAnsweredWhenPicked: false,
  });

  const aiChatRecordApprovalAnsweringToolCallIds = useAtomFamilyStateValue(
    aiChatRecordApprovalAnsweringToolCallIdsFamilyState,
    { threadId },
  );
  const queuedToolCallCount = useAtomFamilySelectorValue(
    aiChatThreadQueuedToolCallCountFamilySelector,
    { threadId },
  );

  const pendingToolCalls = toolCallRequests.flatMap((toolCallRequest) =>
    toolCallRequest.status === 'pending'
      ? [toolCallRequest.pendingToolCall]
      : [],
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
      pendingToolCalls.some(({ toolCallId }) =>
        aiChatRecordApprovalAnsweringToolCallIds.includes(toolCallId),
      ));

  if (isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck recordApprovals={pendingRecordApprovals} />
    );
  }

  const isSelectionOfThread = selection.threadId === threadId;
  const currentIndex = getCurrentAiChatToolCallRequestIndex({
    toolCallRequests,
    selectedToolCallId: isSelectionOfThread ? selection.toolCallId : null,
    isSelectedRequestAnsweredWhenPicked:
      isSelectionOfThread && selection.isAnsweredWhenPicked,
  });
  const requestCount = toolCallRequests.length;
  const requestNumber = currentIndex + 1;

  const selectRequest = (index: number) =>
    setSelection({
      threadId,
      toolCallId: toolCallRequests[index].toolCallId,
      isAnsweredWhenPicked: toolCallRequests[index].status === 'answered',
    });

  const hasSeveralRequests = requestCount > 1;
  const isLastRequestOfQueuedBatch =
    pendingToolCalls.length === 1 &&
    toolCallRequests[currentIndex]?.status === 'pending' &&
    queuedToolCallCount > 0;

  return (
    <StyledRequests>
      {(hasSeveralRequests || isLastRequestOfQueuedBatch) && (
        <StyledStepper>
          {hasSeveralRequests && (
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
          )}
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
