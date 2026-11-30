import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { CountPager } from 'twenty-ui/components/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatRecordApprovalDeck } from '@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatThreadQueuedToolCallCountFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadQueuedToolCallCountFamilySelector';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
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
  pendingToolCalls: AiChatPendingToolCall[];
};

type RequestSelection = {
  threadId: string | null;
  toolCallId: string | null;
  index: number;
  batchToolCallIds: string[];
};

export const AiChatPendingToolCallRequests = ({
  pendingToolCalls,
}: AiChatPendingToolCallRequestsProps) => {
  const { t } = useLingui();
  const { threadId } = useAiChatInstanceOrThrow();
  const [selection, setSelection] = useState<RequestSelection>({
    threadId: null,
    toolCallId: null,
    index: 0,
    batchToolCallIds: [],
  });

  const aiChatRecordApprovalAnsweringToolCallIds = useAtomFamilyStateValue(
    aiChatRecordApprovalAnsweringToolCallIdsFamilyState,
    { threadId },
  );
  const queuedToolCallCount = useAtomFamilySelectorValue(
    aiChatThreadQueuedToolCallCountFamilySelector,
    { threadId },
  );

  const requestCount = pendingToolCalls.length;
  const pendingRecordApprovals = pendingToolCalls.filter(
    isAiChatPendingRecordApproval,
  );
  const isReviewingRecordApprovals =
    pendingRecordApprovals.length === requestCount &&
    (requestCount > 1 ||
      aiChatRecordApprovalAnsweringToolCallIds.includes(
        pendingToolCalls[0].toolCallId,
      ));

  if (isReviewingRecordApprovals) {
    return (
      <AiChatRecordApprovalDeck recordApprovals={pendingRecordApprovals} />
    );
  }

  const selectedIndex = pendingToolCalls.findIndex(
    (pendingToolCall) => pendingToolCall.toolCallId === selection.toolCallId,
  );
  const isSameBatch =
    selection.threadId === threadId &&
    pendingToolCalls.some((pendingToolCall) =>
      selection.batchToolCallIds.includes(pendingToolCall.toolCallId),
    );
  const previousIndex = isSameBatch ? selection.index : 0;
  const currentIndex =
    selectedIndex >= 0
      ? selectedIndex
      : Math.min(previousIndex, requestCount - 1);
  const requestNumber = currentIndex + 1;

  const selectRequest = (index: number) =>
    setSelection({
      threadId,
      toolCallId: pendingToolCalls[index].toolCallId,
      index,
      batchToolCallIds: pendingToolCalls.map(
        (pendingToolCall) => pendingToolCall.toolCallId,
      ),
    });

  const hasSeveralRequests = requestCount > 1;
  const isLastRequestOfQueuedBatch =
    !hasSeveralRequests && queuedToolCallCount > 0;

  return (
    <StyledRequests>
      {(hasSeveralRequests || isLastRequestOfQueuedBatch) && (
        <StyledStepper>
          {hasSeveralRequests && (
            <>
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
                {t`Nothing runs until every request is answered`}
              </StyledBatchHint>
            </>
          )}
          {isLastRequestOfQueuedBatch && (
            <StyledBatchHint>
              {t`Approved requests run once this one is answered`}
            </StyledBatchHint>
          )}
        </StyledStepper>
      )}
      {pendingToolCalls.map((pendingToolCall, index) => (
        <div key={pendingToolCall.toolCallId} hidden={index !== currentIndex}>
          <AiChatAskCard
            pendingToolCall={pendingToolCall}
            isActive={index === currentIndex}
          />
        </div>
      ))}
    </StyledRequests>
  );
};
