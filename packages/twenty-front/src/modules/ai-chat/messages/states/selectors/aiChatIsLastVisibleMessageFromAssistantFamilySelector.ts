import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';
import { isHiddenAiChatMessage } from '@/ai-chat/messages/utils/isHiddenAiChatMessage';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatIsLastVisibleMessageFromAssistantFamilySelector =
  createAtomFamilySelector<boolean, string | null>({
    key: 'aiChatIsLastVisibleMessageFromAssistantFamilySelector',
    get:
      (threadId) =>
      ({ get }) =>
        get(aiChatThreadDisplayedMessagesFamilyState, { threadId }).findLast(
          (message) => !isHiddenAiChatMessage(message),
        )?.role === INBOX_MESSAGE_ROLE.ASSISTANT,
  });
