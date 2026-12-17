import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadInboxStatusFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadInboxStatusFamilySelector';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { sortAiChatThreadsByLastActivityDesc } from '@/ai-chat/threads/utils/sortAiChatThreadsByLastActivityDesc';
import { inboxRecentThreadsSelector } from '@/inbox/states/selectors/inboxRecentThreadsSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const inboxVisibleRecentThreadsSelector = createAtomSelector<
  AiChatThreadRecord[]
>({
  key: 'inboxVisibleRecentThreadsSelector',
  get: ({ get }) =>
    sortAiChatThreadsByLastActivityDesc(
      get(inboxRecentThreadsSelector).filter(
        (thread) =>
          !isDefined(thread.deletedAt) &&
          (!isDefined(thread.channelId) ||
            get(aiChatThreadInboxStatusFamilySelector, thread.id).scope !==
              'NONE'),
      ),
    ),
});
