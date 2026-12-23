import { inboxRecentThreadIdsState } from '@/inbox/states/inboxRecentThreadIdsState';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { isDefined } from 'twenty-shared/utils';

export const inboxRecentThreadsSelector = createAtomSelector<
  AiChatThreadRecord[]
>({
  key: 'inboxRecentThreadsSelector',
  get: ({ get }) =>
    (get(inboxRecentThreadIdsState) ?? [])
      .map((threadId) => get(aiChatThreadRecordFamilySelector, threadId))
      .filter(isDefined),
});
