import { useCallback, useEffect, useRef, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';

import { INBOX_UNREAD_COUNT_REFRESH_MS } from '../constants/INBOX_UNREAD_COUNT_REFRESH_MS';
import { SessionEndedError } from '../errors/SessionEndedError';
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
      .catch((error: unknown) => {
        // A count the person can no longer open is cleared; otherwise the last one is kept
        if (error instanceof SessionEndedError) {
          setUnreadCount(0);

          return;
        }

        console.warn(
          doNotTranslate('Could not refresh the Inbox unread count'),
          error,
        );
      });
  }, []);

  useEffect(() => {
    // A hidden pane needs no fresh count until it is shown again
    const refreshWhileVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    };

    refreshWhileVisible();

    const intervalId = window.setInterval(
      refreshWhileVisible,
      INBOX_UNREAD_COUNT_REFRESH_MS,
    );

    document.addEventListener('visibilitychange', refreshWhileVisible);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshWhileVisible);
    };
  }, [refreshUnreadCount]);

  return { unreadCount, refreshUnreadCount };
};
