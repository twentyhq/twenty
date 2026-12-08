import { isDefined } from 'twenty-shared/utils';

import { type InboxChannelSummary } from '@/inbox/types/InboxChannelSummary';
import { type InboxSummaryViewIds } from '@/inbox/types/InboxSummaryViewIds';

export const computeInboxChannelSummariesFromViewCounts = ({
  channelViewIdsByChannelId,
  inboxThreadViewCounts,
}: {
  channelViewIdsByChannelId: InboxSummaryViewIds['byChannelId'];
  inboxThreadViewCounts: Record<string, number>;
}): Record<string, InboxChannelSummary> => {
  const getViewCount = (viewId: string | undefined) =>
    isDefined(viewId) ? (inboxThreadViewCounts[viewId] ?? 0) : 0;

  return Object.fromEntries(
    Object.entries(channelViewIdsByChannelId).map(
      ([channelId, channelViewIds]) => [
        channelId,
        {
          openCount: getViewCount(channelViewIds.open),
          needsInputCount: 0,
          mentionedCount: getViewCount(channelViewIds.mentions),
          assignedToMeCount: 0,
          assignedCount: 0,
          unassignedCount: 0,
          snoozedCount: getViewCount(channelViewIds.snoozed),
          doneCount: getViewCount(channelViewIds.done),
        },
      ],
    ),
  );
};
