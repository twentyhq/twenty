import { useCallback } from 'react';

import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { useLoadInboxThreadList } from '@/inbox/hooks/useLoadInboxThreadList';
import { useRefreshInboxAttention } from '@/inbox/hooks/useRefreshInboxAttention';

export const useReloadInboxThreads = () => {
  const { loadInboxThreadList: refreshRecentThreads } =
    useLoadInboxThreadList();
  const { leaveRemovedInboxThread } = useLeaveRemovedInboxThread();
  const { refreshInboxAttention } = useRefreshInboxAttention();

  const reloadThreads = useCallback(async () => {
    refreshInboxAttention();
    await refreshRecentThreads();
    await leaveRemovedInboxThread();
  }, [leaveRemovedInboxThread, refreshInboxAttention, refreshRecentThreads]);

  return { refreshRecentThreads, reloadThreads };
};
