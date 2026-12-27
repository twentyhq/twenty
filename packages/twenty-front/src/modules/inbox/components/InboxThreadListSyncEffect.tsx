import { useEffect } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { aiChatThreadReplyErrorFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyErrorFamilyState';
import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { INBOX_THREAD_UNTRACKED_OPERATION_TYPES } from '@/inbox/constants/InboxThreadUntrackedOperationTypes';
import { useHandleInboxThreadRecordOperation } from '@/inbox/hooks/useHandleInboxThreadRecordOperation';
import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { useRefreshInboxAttention } from '@/inbox/hooks/useRefreshInboxAttention';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useListenToEventsForQuery } from '@/sse-db-event/hooks/useListenToEventsForQuery';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

const INBOX_THREADS_OPERATION_SIGNATURE = {
  objectNameSingular: StandardObjectNameSingular.InboxThread,
  variables: {},
};

export const InboxThreadListSyncEffect = () => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
  });
  const aiChatPageThreadId = useAiChatPageThreadId();
  const aiChatThreadReplyError = useAtomFamilyStateValue(
    aiChatThreadReplyErrorFamilyState,
    { threadId: aiChatPageThreadId ?? null },
  );

  // Mounted for the whole session so the member's read state is loaded
  // whether or not a thread list is on screen
  const { threads, refreshThreads } = useRecentInboxThreads();
  const { leaveRemovedInboxThread } = useLeaveRemovedInboxThread();
  const { refreshInboxAttention } = useRefreshInboxAttention();
  const { handleInboxThreadRecordOperation } =
    useHandleInboxThreadRecordOperation();

  const handleUntrackedThreadChange = () => {
    refreshInboxAttention();

    return leaveRemovedInboxThread(threads);
  };

  useListenToEventsForQuery({
    queryId: 'inbox-thread-record-operations',
    operationSignature: INBOX_THREADS_OPERATION_SIGNATURE,
    onSseReconnected: handleUntrackedThreadChange,
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleInboxThreadRecordOperation,
    objectMetadataItemId: objectMetadataItem.id,
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleUntrackedThreadChange,
    objectMetadataItemId: objectMetadataItem.id,
    operationTypes: INBOX_THREAD_UNTRACKED_OPERATION_TYPES,
  });

  const isPageThreadNotFound = isGraphqlErrorOfType(
    aiChatThreadReplyError,
    'NOT_FOUND',
  );

  useEffect(() => {
    if (isPageThreadNotFound) {
      refreshThreads();
    }
  }, [isPageThreadNotFound, refreshThreads]);

  return null;
};
