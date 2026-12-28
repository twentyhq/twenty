import { useEffect, useState } from 'react';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { INBOX_THREADS_LOAD_MAX_RETRY_COUNT } from '@/inbox/constants/InboxThreadsLoadMaxRetryCount';
import { INBOX_THREADS_LOAD_RETRY_DELAY_MS } from '@/inbox/constants/InboxThreadsLoadRetryDelayMs';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

// Read marking and thread actions stay off app-wide until a first load succeeds
export const useRetryFailedInboxThreadsLoad = ({
  hasLoadFailed,
  refreshThreads,
}: {
  hasLoadFailed: boolean;
  refreshThreads: () => void;
}) => {
  const { isLoaded } = useAtomStateValue(aiChatThreadParticipantsState);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (
      !hasLoadFailed ||
      isLoaded ||
      retryCount >= INBOX_THREADS_LOAD_MAX_RETRY_COUNT
    ) {
      return;
    }

    const retryTimeoutId = window.setTimeout(
      () => {
        setRetryCount(retryCount + 1);
        refreshThreads();
      },
      INBOX_THREADS_LOAD_RETRY_DELAY_MS * 3 ** retryCount,
    );

    return () => window.clearTimeout(retryTimeoutId);
  }, [hasLoadFailed, isLoaded, refreshThreads, retryCount]);
};
