import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';

export const isReviewingAiChatRecordApprovals = ({
  pendingToolCalls,
  recordApprovalAnsweringToolCallIds,
}: {
  pendingToolCalls: AiChatPendingToolCall[];
  recordApprovalAnsweringToolCallIds: string[];
}): boolean =>
  pendingToolCalls.every(isAiChatPendingRecordApproval) &&
  (pendingToolCalls.length > 1 ||
    pendingToolCalls.some(({ toolCallId }) =>
      recordApprovalAnsweringToolCallIds.includes(toolCallId),
    ));
