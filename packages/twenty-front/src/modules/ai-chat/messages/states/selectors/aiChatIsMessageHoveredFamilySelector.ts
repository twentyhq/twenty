import { aiChatHoveredMessageIdState } from '@/ai-chat/messages/states/aiChatHoveredMessageIdState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatIsMessageHoveredFamilySelector = createAtomFamilySelector<
  boolean,
  string
>({
  key: 'aiChatIsMessageHoveredFamilySelector',
  get:
    (messageId) =>
    ({ get }) =>
      get(aiChatHoveredMessageIdState) === messageId,
});
