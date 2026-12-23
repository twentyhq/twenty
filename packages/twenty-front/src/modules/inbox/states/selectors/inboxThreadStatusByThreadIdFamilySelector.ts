import { type InboxThreadStatus } from 'twenty-shared/ai';

import { aiChatThreadInboxStatusFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadInboxStatusFamilySelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const inboxThreadStatusByThreadIdFamilySelector =
  createAtomFamilySelector<Record<string, InboxThreadStatus>, string[]>({
    key: 'inboxThreadStatusByThreadIdFamilySelector',
    get:
      (threadIds) =>
      ({ get }) =>
        Object.fromEntries(
          threadIds.map((threadId) => [
            threadId,
            get(aiChatThreadInboxStatusFamilySelector, threadId),
          ]),
        ),
    areEqual: isDeeplyEqual,
  });
