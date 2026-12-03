import { isPlainObject } from 'twenty-shared/utils';

import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { isAiChatPendingRecordApproval } from '@/ai-chat/tool-calls/utils/isAiChatPendingRecordApproval';
import { isAiChatRecordApprovalTemplate } from '@/ai-chat/tool-calls/utils/isAiChatRecordApprovalTemplate';

const isRecordApprovalRequest = (toolCallRequest: AiChatToolCallRequest) => {
  if (toolCallRequest.status === 'pending') {
    return isAiChatPendingRecordApproval(toolCallRequest.pendingToolCall);
  }

  const { output } = toolCallRequest.toolPart;

  return (
    isPlainObject(output) &&
    isPlainObject(output.result) &&
    isPlainObject(output.result.proposal) &&
    isAiChatRecordApprovalTemplate(output.result.proposal.template)
  );
};

export const isReviewingAiChatRecordApprovals = (
  toolCallRequests: AiChatToolCallRequest[],
): boolean =>
  toolCallRequests.length > 1 &&
  toolCallRequests.every(isRecordApprovalRequest);
