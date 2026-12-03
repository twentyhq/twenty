import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';

export const isAiChatRecordApprovalTemplate = (
  template: unknown,
): template is AiChatPendingRecordApproval['proposal']['template'] =>
  template === 'recordCreate' ||
  template === 'recordUpdate' ||
  template === 'recordDelete';
