import { type createStore } from 'jotai';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { inboxRecentThreadIdsState } from '@/inbox/states/inboxRecentThreadIdsState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';

export const setInboxThreadList = ({
  store,
  threads,
}: {
  store: ReturnType<typeof createStore>;
  threads: AiChatThreadRecord[];
}) => {
  for (const thread of threads) {
    store.set(recordStoreFamilyState.atomFamily(thread.id), thread);
  }

  store.set(
    inboxRecentThreadIdsState.atom,
    threads.map(({ id }) => id),
  );
};
