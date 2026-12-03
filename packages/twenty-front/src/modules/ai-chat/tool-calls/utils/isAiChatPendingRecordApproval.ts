import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

export const isAiChatPendingRecordApproval = (
  pendingToolCall: AiChatPendingToolCall,
): pendingToolCall is AiChatPendingToolCall & AiChatPendingRecordApproval =>
  pendingToolCall.kind === 'toolCallApproval' &&
  (pendingToolCall.proposal.template === 'recordCreate' ||
    pendingToolCall.proposal.template === 'recordUpdate' ||
    pendingToolCall.proposal.template === 'recordDelete');
