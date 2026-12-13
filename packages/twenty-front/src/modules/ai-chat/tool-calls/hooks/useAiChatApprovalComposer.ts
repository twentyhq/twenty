import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';

export const useAiChatApprovalComposer = () => {
  const pendingToolCalls = useAiChatPendingToolCalls();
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
