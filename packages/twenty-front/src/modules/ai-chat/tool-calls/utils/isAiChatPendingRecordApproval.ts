import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
import { isAiChatRecordApprovalTemplate } from '@/ai-chat/tool-calls/utils/isAiChatRecordApprovalTemplate';

export const isAiChatPendingRecordApproval = (
  pendingToolCall: AiChatPendingToolCall,
): pendingToolCall is AiChatPendingToolCall & AiChatPendingRecordApproval =>
  pendingToolCall.kind === 'toolCallApproval' &&
  isAiChatRecordApprovalTemplate(pendingToolCall.proposal.template);
