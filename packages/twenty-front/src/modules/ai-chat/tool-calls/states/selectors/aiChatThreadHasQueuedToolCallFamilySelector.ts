import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { isQueuedToolCallPart } from '@/ai-chat/tool-calls/utils/isQueuedToolCallPart';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatThreadHasQueuedToolCallFamilySelector =
  createAtomFamilySelector<boolean, { threadId: string }>({
    key: 'aiChatThreadHasQueuedToolCallFamilySelector',
    get:
      ({ threadId }) =>
      ({ get }) =>
        get(aiChatThreadDisplayedMessagesFamilyState, { threadId }).some(
          (message) => message.parts.some(isQueuedToolCallPart),
        ),
  });
