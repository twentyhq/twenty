import { aiChatThreadToolCallRequestsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadToolCallRequestsFamilySelector';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const aiChatThreadPendingToolCallsFamilySelector =
  createAtomFamilySelector<AiChatPendingToolCall[], { threadId: string }>({
    key: 'aiChatThreadPendingToolCallsFamilySelector',
    get:
      ({ threadId }) =>
      ({ get }) =>
        get(aiChatThreadToolCallRequestsFamilySelector, { threadId }).flatMap(
          (toolCallRequest) =>
            toolCallRequest.status === 'pending'
              ? [toolCallRequest.pendingToolCall]
              : [],
        ),
    areEqual: isDeeplyEqual,
  });
