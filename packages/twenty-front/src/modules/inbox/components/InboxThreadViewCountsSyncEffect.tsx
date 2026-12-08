import { useEffect } from 'react';

import { useRefreshInboxThreadViewCounts } from '@/inbox/hooks/useRefreshInboxThreadViewCounts';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { inboxSummaryViewIdsSelector } from '@/inbox/states/selectors/inboxSummaryViewIdsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const InboxThreadViewCountsSyncEffect = () => {
  const inboxSummaryViewIds = useAtomStateValue(inboxSummaryViewIdsSelector);
  const selectedChannelId = useAtomStateValue(
    inboxSelectedChannelViewSelector,
  )?.channelId;
  const { refreshInboxThreadViewCounts } = useRefreshInboxThreadViewCounts();

  useEffect(() => {
    void refreshInboxThreadViewCounts();
  }, [inboxSummaryViewIds, refreshInboxThreadViewCounts, selectedChannelId]);

  return null;
};
