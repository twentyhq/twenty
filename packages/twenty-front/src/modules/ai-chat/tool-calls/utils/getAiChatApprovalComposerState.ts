import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

export const getAiChatApprovalComposerState = (
  pendingToolCalls: AiChatPendingToolCall[],
) => {
  const hasPendingToolCalls = pendingToolCalls.length > 0;
  const isComposerShown = pendingToolCalls.every(
    (toolCall) =>
      toolCall.kind === 'toolCallApproval' && !toolCall.isPostedByWorkflow,
  );

  return {
    hasPendingToolCalls,
    isComposerShown,
    hasApprovalComposer: hasPendingToolCalls && isComposerShown,
  };
};
