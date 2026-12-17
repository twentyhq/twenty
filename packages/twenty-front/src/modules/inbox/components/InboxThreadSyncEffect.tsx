import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { useAddInboxThread } from '@/inbox/hooks/useAddInboxThread';
import { useHandleInboxThreadRecordOperation } from '@/inbox/hooks/useHandleInboxThreadRecordOperation';
import { useInboxThreadSyncStatus } from '@/inbox/hooks/useInboxThreadSyncStatus';
import { useRefreshShownInboxThreadList } from '@/inbox/hooks/useRefreshShownInboxThreadList';
import { useReloadInboxThreads } from '@/inbox/hooks/useReloadInboxThreads';
import { inboxRecentThreadsLoadingSelector } from '@/inbox/states/selectors/inboxRecentThreadsLoadingSelector';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useListenToEventsForQuery } from '@/sse-db-event/hooks/useListenToEventsForQuery';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';
import { isInboxPath } from '~/utils/isInboxPath';

const INBOX_THREADS_LOAD_RETRY_DELAY_MS = 3000;

const INBOX_THREADS_OPERATION_SIGNATURE = {
  objectNameSingular: StandardObjectNameSingular.InboxThread,
  variables: {},
};

export const InboxThreadSyncEffect = () => {
  const { chatObjectMetadataItemId, isThreadSyncEnabled, canLoadChatThreads } =
    useInboxThreadSyncStatus();
  const areFieldMetadataItemsLoaded = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'fieldMetadataItems',
  );
  const inboxRecentThreadsLoading = useAtomStateValue(
    inboxRecentThreadsLoadingSelector,
  );
  const aiChatPageThreadId = useAiChatPageThreadId();
  const aiChatPageThreadRecord = useAtomFamilySelectorValue(
    aiChatThreadRecordFamilySelector,
    aiChatPageThreadId ?? '',
  );
  const aiChatThreadReplyError = useAtomFamilyStateValue(
    aiChatThreadReplyErrorFamilyState,
    { threadId: aiChatPageThreadId ?? null },
  );

  const { refreshShownInboxThreadList } = useRefreshShownInboxThreadList();
  const { prependInboxThreadToRecentList } = useAddInboxThread();
  const { pathname } = useLocation();
  const isInboxPage = isInboxPath(pathname);
  const { refreshRecentThreads, reloadThreads } = useReloadInboxThreads();
  const { handleInboxThreadRecordOperation } =
    useHandleInboxThreadRecordOperation();

  useEffect(() => {
    if (
      !isInboxPage ||
      !areFieldMetadataItemsLoaded ||
      !canLoadChatThreads ||
      !inboxRecentThreadsLoading
    ) {
      return;
    }

    let isActive = true;
    let retryTimeoutId: number | undefined;

    const refreshUntilLoaded = async () => {
      const inboxThreads = await refreshRecentThreads();

      if (!isActive) {
        return;
      }

      if (isDefined(inboxThreads)) {
        refreshShownInboxThreadList();
        return;
      }

      retryTimeoutId = window.setTimeout(
        () => void refreshUntilLoaded(),
        INBOX_THREADS_LOAD_RETRY_DELAY_MS,
      );
    };

    void refreshUntilLoaded();

    return () => {
      isActive = false;

      if (isDefined(retryTimeoutId)) {
        window.clearTimeout(retryTimeoutId);
      }
    };
  }, [
    inboxRecentThreadsLoading,
    areFieldMetadataItemsLoaded,
    canLoadChatThreads,
    isInboxPage,
    refreshRecentThreads,
    refreshShownInboxThreadList,
  ]);

  useListenToEventsForQuery({
    queryId: 'inbox-thread-record-operations',
    operationSignature: INBOX_THREADS_OPERATION_SIGNATURE,
    skip: !isThreadSyncEnabled,
    onSseReconnected: reloadThreads,
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleInboxThreadRecordOperation,
    objectMetadataItemId: chatObjectMetadataItemId,
    enabled: isThreadSyncEnabled,
  });

  const isPageThreadFetched = isDefined(
    aiChatPageThreadRecord?.conversationType,
  );
  const isPageThreadNotFound = isGraphqlErrorOfType(
    aiChatThreadReplyError,
    'NOT_FOUND',
  );

  useEffect(() => {
    if (isDefined(aiChatPageThreadId) && isPageThreadFetched) {
      prependInboxThreadToRecentList(aiChatPageThreadId);
    }
  }, [aiChatPageThreadId, isPageThreadFetched, prependInboxThreadToRecentList]);

  useEffect(() => {
    if (isInboxPage && isPageThreadNotFound) {
      void refreshRecentThreads();
    }
  }, [isInboxPage, isPageThreadNotFound, refreshRecentThreads]);

  return null;
};
