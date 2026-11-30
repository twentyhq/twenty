import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { isQueuedToolCallPart } from '@/ai-chat/tool-calls/utils/isQueuedToolCallPart';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatThreadQueuedToolCallCountFamilySelector =
  createAtomFamilySelector<number, { threadId: string }>({
    key: 'aiChatThreadQueuedToolCallCountFamilySelector',
    get:
      ({ threadId }) =>
      ({ get }) =>
        get(aiChatThreadDisplayedMessagesFamilyState, { threadId }).reduce(
          (count, message) =>
            count + message.parts.filter(isQueuedToolCallPart).length,
          0,
        ),
  });
