import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { areAiChatToolCallRequestsEqual } from '@/ai-chat/tool-calls/utils/areAiChatToolCallRequestsEqual';
import { getAiChatToolCallRequests } from '@/ai-chat/tool-calls/utils/getAiChatToolCallRequests';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatThreadToolCallRequestsFamilySelector =
  createAtomFamilySelector<AiChatToolCallRequest[], { threadId: string }>({
    key: 'aiChatThreadToolCallRequestsFamilySelector',
    get:
      ({ threadId }) =>
      ({ get }) =>
        get(aiChatThreadIsStreamingFamilySelector, { threadId })
          ? []
          : get(aiChatThreadDisplayedMessagesFamilyState, {
              threadId,
            }).flatMap((message) => getAiChatToolCallRequests(message.parts)),
    areEqual: areAiChatToolCallRequestsEqual,
  });
