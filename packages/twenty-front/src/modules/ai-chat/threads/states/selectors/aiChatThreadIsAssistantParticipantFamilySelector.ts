import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const aiChatThreadIsAssistantParticipantFamilySelector =
  createAtomFamilySelector<boolean, string | null>({
    key: 'aiChatThreadIsAssistantParticipantFamilySelector',
    get:
      (threadId) =>
      ({ get }) => {
        if (!isDefined(threadId)) {
          return true;
        }

        return (
          get(aiChatThreadRecordFamilySelector, threadId)
            ?.isAssistantParticipant ?? true
        );
      },
  });
