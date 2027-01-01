import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { useAddAiChatThreadParticipants } from '@/ai-chat/threads/hooks/useAddAiChatThreadParticipants';
import { useFetchAiChatThreadsPage } from '@/ai-chat/threads/hooks/useFetchAiChatThreadsPage';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { mergeLoadedAiChatThread } from '@/ai-chat/threads/utils/mergeLoadedAiChatThread';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { useCaptureInboxSession } from '@/inbox/hooks/useCaptureInboxSession';
import { inboxRecentThreadIdsState } from '@/inbox/states/inboxRecentThreadIdsState';
import { inboxRecentThreadsRequestIdState } from '@/inbox/states/inboxRecentThreadsRequestIdState';
import { mergeInboxThreadListIds } from '@/inbox/utils/mergeInboxThreadListIds';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';

export const useLoadInboxThreadList = () => {
  const store = useStore();
  const { fetchAiChatThreadsPage } = useFetchAiChatThreadsPage();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();
  const { addAiChatThreadParticipants } = useAddAiChatThreadParticipants();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();
  const { captureInboxSession } = useCaptureInboxSession();

  const loadInboxThreadList = useCallback(async () => {
    const threadIdsBeforeRequest =
      store.get(inboxRecentThreadIdsState.atom) ?? [];
    const { isSameSession } = captureInboxSession();
    const requestId = store.get(inboxRecentThreadsRequestIdState.atom) + 1;

    store.set(inboxRecentThreadsRequestIdState.atom, requestId);

    const isCurrentRequest = () =>
      isSameSession() &&
      store.get(inboxRecentThreadsRequestIdState.atom) === requestId;

    const page = await fetchAiChatThreadsPage({ lastCursor: null });

    if (!isDefined(page) || !isCurrentRequest()) {
      return undefined;
    }

    const pageThreadIds = page.threads.map(({ id }) => id);
    const selectedThreadId = getCurrentAiChatPageThreadId(store);

    await refreshAiChatThreadPermissions([
      ...pageThreadIds,
      ...(isDefined(selectedThreadId) && isValidUuid(selectedThreadId)
        ? [selectedThreadId]
        : []),
    ]);

    if (!isCurrentRequest()) {
      return undefined;
    }

    upsertRecordsInStore({
      partialRecords: page.threads.map((loadedThread) =>
        mergeLoadedAiChatThread({
          loadedThread,
          storedThread: store.get(
            aiChatThreadRecordFamilySelector.selectorFamily(loadedThread.id),
          ),
        }),
      ),
    });
    addAiChatThreadParticipants(page.participants);

    store.set(
      inboxRecentThreadIdsState.atom,
      mergeInboxThreadListIds({
        threadIdsBeforeRequest,
        currentThreadIds: store.get(inboxRecentThreadIdsState.atom) ?? [],
        pageThreadIds,
      }),
    );

    return page.threads;
  }, [
    addAiChatThreadParticipants,
    captureInboxSession,
    fetchAiChatThreadsPage,
    refreshAiChatThreadPermissions,
    store,
    upsertRecordsInStore,
  ]);

  return { loadInboxThreadList };
};
