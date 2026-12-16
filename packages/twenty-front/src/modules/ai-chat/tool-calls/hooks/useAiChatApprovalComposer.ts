import { useAiChatPendingToolCalls } from '@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls';
import { getAiChatApprovalComposerState } from '@/ai-chat/tool-calls/utils/getAiChatApprovalComposerState';

export const useAiChatApprovalComposer = () => {
  const pendingToolCalls = useAiChatPendingToolCalls();

  return getAiChatApprovalComposerState(pendingToolCalls);
};
