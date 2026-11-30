import { aiChatThreadToolCallRequestsFamilySelector } from '@/ai-chat/tool-calls/states/selectors/aiChatThreadToolCallRequestsFamilySelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatThreadIsToolCallInRequestStackFamilySelector =
  createAtomFamilySelector<boolean, { threadId: string; toolCallId: string }>({
    key: 'aiChatThreadIsToolCallInRequestStackFamilySelector',
    get:
      ({ threadId, toolCallId }) =>
      ({ get }) =>
        get(aiChatThreadToolCallRequestsFamilySelector, { threadId }).some(
          (toolCallRequest) => toolCallRequest.toolCallId === toolCallId,
        ),
  });
