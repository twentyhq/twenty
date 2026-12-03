import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';

export const isReviewingAiChatRecordApprovals = ({
  toolCallRequests,
  recordApprovalAnsweringToolCallIds,
}: {
  toolCallRequests: AiChatToolCallRequest[];
  recordApprovalAnsweringToolCallIds: string[];
}): boolean => {
  const isRecordApprovalDeckAnswer = ({ toolCallId }: AiChatToolCallRequest) =>
    recordApprovalAnsweringToolCallIds.includes(toolCallId);
  const pendingRequests = toolCallRequests.filter(
    ({ status }) => status === 'pending',
  );

  return (
    toolCallRequests.every((toolCallRequest) =>
      toolCallRequest.status === 'pending'
        ? isAiChatPendingRecordApproval(toolCallRequest.pendingToolCall)
        : isRecordApprovalDeckAnswer(toolCallRequest),
    ) &&
    (pendingRequests.length > 1 ||
      pendingRequests.some(isRecordApprovalDeckAnswer))
  );
};
