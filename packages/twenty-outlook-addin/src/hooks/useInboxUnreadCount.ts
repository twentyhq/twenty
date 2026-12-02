import { useCallback, useEffect, useState } from 'react';

import { INBOX_UNREAD_COUNT_REFRESH_MS } from '../constants/INBOX_UNREAD_COUNT_REFRESH_MS';
import { fetchInboxUnreadCount } from '../utils/inbox/fetchInboxUnreadCount';

export const useInboxUnreadCount = () => {
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(() => {
    fetchInboxUnreadCount()
      .then(setUnreadCount)
      // The badge is a hint, so a workspace without the Inbox just shows none
      .catch(() => setUnreadCount(0));
  }, []);

  useEffect(() => {
    refreshUnreadCount();

    const intervalId = window.setInterval(
      refreshUnreadCount,
      INBOX_UNREAD_COUNT_REFRESH_MS,
    );

    return () => window.clearInterval(intervalId);
  }, [refreshUnreadCount]);

  return { unreadCount, refreshUnreadCount };
};
