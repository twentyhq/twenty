import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type InboxThreadConversationType } from 'twenty-shared/ai';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { AI_CHAT_THREAD_RECORD_GQL_FIELDS } from '@/ai-chat/threads/constants/AiChatThreadRecordGqlFields';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { useStoreLoadedAiChatThreads } from '@/ai-chat/threads/hooks/useStoreLoadedAiChatThreads';
import { aiChatThreadPermissionsFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadPermissionsFamilySelector';
import { type LoadedAiChatThread } from '@/ai-chat/threads/types/LoadedAiChatThread';
import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { inboxThreadStatusByThreadIdFamilySelector } from '@/inbox/states/selectors/inboxThreadStatusByThreadIdFamilySelector';
import { getRecentInboxThreads } from '@/inbox/utils/getRecentInboxThreads';
import { shouldRefreshRecentInboxThreads } from '@/inbox/utils/shouldRefreshRecentInboxThreads';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { isFetchingMoreRecordsFamilyState } from '@/object-record/states/isFetchingMoreRecordsFamilyState';
import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { logError } from '~/utils/logError';

export const useRecentInboxThreads = (
  conversationType?: InboxThreadConversationType,
) => {
  const store = useStore();
  const { storeLoadedAiChatThreads } = useStoreLoadedAiChatThreads();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();

  // The member's read state and the thread pages read the stores, not this query
  const handleThreadsLoaded = useCallback(
    (loadedThreads: LoadedAiChatThread[]) => {
      storeLoadedAiChatThreads(loadedThreads);

      const threadIdsWithoutPermissions = loadedThreads
        .map(({ id }) => id)
        .filter(
          (threadId) =>
            !isDefined(
              store.get(
                aiChatThreadPermissionsFamilySelector.selectorFamily(threadId),
              ),
            ),
        );

      if (isNonEmptyArray(threadIdsWithoutPermissions)) {
        void refreshAiChatThreadPermissions(threadIdsWithoutPermissions);
      }
    },
    [refreshAiChatThreadPermissions, store, storeLoadedAiChatThreads],
  );

  const query = useFindManyRecords<LoadedAiChatThread>({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    recordGqlFields: AI_CHAT_THREAD_RECORD_GQL_FIELDS,
    orderBy: [{ lastActivityAt: 'DescNullsLast' }],
    filter: isDefined(conversationType)
      ? { conversationType: { eq: conversationType } }
      : undefined,
    limit: QUERY_MAX_RECORDS,
    shouldIncludeTotalCount: false,
    fetchPolicy: 'cache-first',
    onCompleted: handleThreadsLoaded,
  });
  const threadStatusByThreadId = useAtomFamilySelectorValue(
    inboxThreadStatusByThreadIdFamilySelector,
    query.records.map(({ id }) => id),
  );

  const hasRecords = isNonEmptyArray(query.records);
  const { refetch } = query;
  const refresh = useCallback(() => void refetch().catch(logError), [refetch]);

  useListenToBrowserEvent({
    eventName: SSE_CLIENT_RECONNECTED_EVENT_NAME,
    onBrowserEvent: refresh,
  });

  useListenToObjectRecordOperationBrowserEvent({
    objectMetadataItemId: query.objectMetadataItem.id,
    onObjectRecordOperationBrowserEvent: ({ operation }) => {
      if (
        shouldRefreshRecentInboxThreads({
          operation,
          threadIds: query.records.map(({ id }) => id),
          conversationType,
        })
      ) {
        refresh();
      }
    },
  });

  const fetchMoreThreads = () => {
    const isFetchingMore = store.get(
      isFetchingMoreRecordsFamilyState.atomFamily(query.queryIdentifier),
    );

    if (!isFetchingMore) {
      void query.fetchMoreRecords();
    }
  };

  return {
    threads: getRecentInboxThreads({
      records: query.records,
      threadStatusByThreadId,
    }),
    isLoading: query.loading && !hasRecords,
    isLoadingMore: query.loading && hasRecords,
    hasNextPage: query.hasNextPage,
    endCursor: query.pageInfo?.endCursor,
    fetchMoreThreads: query.loading ? undefined : fetchMoreThreads,
    refreshThreads: refresh,
    hasLoadFailed: isDefined(query.error),
  };
};
