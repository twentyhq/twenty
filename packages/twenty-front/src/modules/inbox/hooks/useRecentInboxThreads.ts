import { useStore } from 'jotai';
import { type InboxThreadConversationType } from 'twenty-shared/ai';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { AI_CHAT_THREAD_RECORD_GQL_FIELDS } from '@/ai-chat/threads/constants/AiChatThreadRecordGqlFields';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { getRecentInboxThreads } from '@/inbox/utils/getRecentInboxThreads';
import { shouldRefreshRecentInboxThreads } from '@/inbox/utils/shouldRefreshRecentInboxThreads';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { isFetchingMoreRecordsFamilyState } from '@/object-record/states/isFetchingMoreRecordsFamilyState';
import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { logError } from '~/utils/logError';

export const useRecentInboxThreads = (
  conversationType?: InboxThreadConversationType,
) => {
  const store = useStore();
  const currentWorkspaceMemberId = useAtomStateValue(
    currentWorkspaceMemberState,
  )?.id;
  const query = useFindManyRecords<AiChatThreadRecord>({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    recordGqlFields: AI_CHAT_THREAD_RECORD_GQL_FIELDS,
    orderBy: [{ lastActivityAt: 'DescNullsLast' }],
    filter: isDefined(conversationType)
      ? { conversationType: { eq: conversationType } }
      : undefined,
    limit: QUERY_MAX_RECORDS,
    shouldIncludeTotalCount: false,
    fetchPolicy: 'cache-first',
  });

  const hasRecords = isNonEmptyArray(query.records);
  const refresh = () => void query.refetch().catch(logError);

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
      currentWorkspaceMemberId,
    }),
    isLoading: query.loading && !hasRecords,
    isLoadingMore: query.loading && hasRecords,
    hasNextPage: query.hasNextPage,
    endCursor: query.pageInfo?.endCursor,
    fetchMoreThreads: query.loading ? undefined : fetchMoreThreads,
  };
};
