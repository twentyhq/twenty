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
import { inboxRecentThreadsRefreshRequestIdState } from '@/inbox/states/inboxRecentThreadsRefreshRequestIdState';
import { mergeInboxThreadListIds } from '@/inbox/utils/mergeInboxThreadListIds';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';

export const useRefreshRecentInboxThreads = () => {
  const store = useStore();
  const { fetchAiChatThreadsPage } = useFetchAiChatThreadsPage();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();
  const { addAiChatThreadParticipants } = useAddAiChatThreadParticipants();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();
  const { captureInboxSession } = useCaptureInboxSession();

  const refreshRecentInboxThreads = useCallback(async () => {
    const { isSameSession } = captureInboxSession();
    const threadIdsBeforeRefresh =
      store.get(inboxRecentThreadIdsState.atom) ?? [];
    const refreshRequestId =
      store.get(inboxRecentThreadsRefreshRequestIdState.atom) + 1;

    store.set(inboxRecentThreadsRefreshRequestIdState.atom, refreshRequestId);

    const isCurrentRefresh = () =>
      isSameSession() &&
      store.get(inboxRecentThreadsRefreshRequestIdState.atom) ===
        refreshRequestId;

    const recentThreadsPage = await fetchAiChatThreadsPage({
      lastCursor: null,
    });

    if (!isDefined(recentThreadsPage) || !isCurrentRefresh()) {
      return false;
    }

    const fetchedThreadIds = recentThreadsPage.threads.map(({ id }) => id);
    const currentPageThreadId = getCurrentAiChatPageThreadId(store);

    await refreshAiChatThreadPermissions([
      ...fetchedThreadIds,
      ...(isDefined(currentPageThreadId) && isValidUuid(currentPageThreadId)
        ? [currentPageThreadId]
        : []),
    ]);

    if (!isCurrentRefresh()) {
      return false;
    }

    upsertRecordsInStore({
      partialRecords: recentThreadsPage.threads.map((loadedThread) =>
        mergeLoadedAiChatThread({
          loadedThread,
          storedThread: store.get(
            aiChatThreadRecordFamilySelector.selectorFamily(loadedThread.id),
          ),
        }),
      ),
    });
    addAiChatThreadParticipants(recentThreadsPage.participants);

    store.set(inboxRecentThreadIdsState.atom, (currentThreadIds) =>
      mergeInboxThreadListIds({
        threadIdsBeforeRefresh,
        currentThreadIds: currentThreadIds ?? [],
        fetchedThreadIds,
      }),
    );

    return true;
  }, [
    addAiChatThreadParticipants,
    captureInboxSession,
    fetchAiChatThreadsPage,
    refreshAiChatThreadPermissions,
    store,
    upsertRecordsInStore,
  ]);

  return { refreshRecentInboxThreads };
};
