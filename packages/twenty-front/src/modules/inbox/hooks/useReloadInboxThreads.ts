import { useCallback } from 'react';

import { INBOX_RECENT_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxRecentThreadListSource';
import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { useLoadInboxThreadList } from '@/inbox/hooks/useLoadInboxThreadList';
import { useRefreshInboxAttention } from '@/inbox/hooks/useRefreshInboxAttention';
import { isInboxPath } from '~/utils/isInboxPath';

export const useReloadInboxThreads = () => {
  const { loadInboxThreadList } = useLoadInboxThreadList();
  const { leaveRemovedInboxThread } = useLeaveRemovedInboxThread();
  const { refreshInboxAttention } = useRefreshInboxAttention();

  const refreshRecentThreads = useCallback(async () => {
    if (!isInboxPath(window.location.pathname)) {
      return undefined;
    }

    return loadInboxThreadList({
      source: INBOX_RECENT_THREAD_LIST_SOURCE,
      mode: 'refresh',
    });
  }, [loadInboxThreadList]);

  const reloadThreads = useCallback(async () => {
    refreshInboxAttention();
    await refreshRecentThreads();
    await leaveRemovedInboxThread();
  }, [leaveRemovedInboxThread, refreshInboxAttention, refreshRecentThreads]);

  return { refreshRecentThreads, reloadThreads };
};
