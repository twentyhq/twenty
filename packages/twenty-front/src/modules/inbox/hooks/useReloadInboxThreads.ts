import { useCallback } from 'react';

import { useLeaveRemovedInboxThread } from '@/inbox/hooks/useLeaveRemovedInboxThread';
import { useRefreshRecentInboxThreads } from '@/inbox/hooks/useRefreshRecentInboxThreads';
import { useRefreshInboxAttention } from '@/inbox/hooks/useRefreshInboxAttention';

export const useReloadInboxThreads = () => {
  const { refreshRecentInboxThreads } = useRefreshRecentInboxThreads();
  const { leaveRemovedInboxThread } = useLeaveRemovedInboxThread();
  const { refreshInboxAttention } = useRefreshInboxAttention();

  const reloadInboxThreads = useCallback(async () => {
    refreshInboxAttention();
    await refreshRecentInboxThreads();
    await leaveRemovedInboxThread();
  }, [
    leaveRemovedInboxThread,
    refreshInboxAttention,
    refreshRecentInboxThreads,
  ]);

  return { refreshRecentInboxThreads, reloadInboxThreads };
};
