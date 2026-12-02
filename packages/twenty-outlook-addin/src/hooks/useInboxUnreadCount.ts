import { useCallback, useEffect, useRef, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';

import { INBOX_UNREAD_COUNT_REFRESH_MS } from '../constants/INBOX_UNREAD_COUNT_REFRESH_MS';
import { fetchInboxUnreadCount } from '../utils/inbox/fetchInboxUnreadCount';

export const useInboxUnreadCount = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const latestRequestRef = useRef(0);

  // Polls and tab switches overlap, so only the latest request may set the count
  const refreshUnreadCount = useCallback(() => {
    latestRequestRef.current += 1;
    const request = latestRequestRef.current;

    fetchInboxUnreadCount()
      .then((count) => {
        if (request === latestRequestRef.current) {
          setUnreadCount(count);
        }
      })
      // The badge is a hint: a failed refresh keeps the last known count
      .catch((error: unknown) =>
        console.warn(
          doNotTranslate('Could not refresh the Inbox unread count'),
          error,
        ),
      );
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
