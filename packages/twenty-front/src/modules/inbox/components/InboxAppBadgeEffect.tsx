import { useEffect } from 'react';

import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { updateAppBadge } from '@/web-push/utils/updateAppBadge';
import { logError } from '~/utils/logError';

export const InboxAppBadgeEffect = () => {
  const { total, isInboxAttentionLoaded } = useInboxAttention();

  useEffect(() => {
    if (!isInboxAttentionLoaded) {
      return;
    }

    updateAppBadge(total.count).catch(logError);
  }, [isInboxAttentionLoaded, total.count]);

  return null;
};
