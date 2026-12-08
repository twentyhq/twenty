import { isDefined } from 'twenty-shared/utils';

import { type InboxSummaryViewIds } from '@/inbox/types/InboxSummaryViewIds';
import { type InboxTriageCounts } from '@/inbox/types/InboxTriageCounts';

export const computeInboxTriageCountsFromViewCounts = ({
  personalViewIds,
  inboxThreadViewCounts,
}: {
  personalViewIds: InboxSummaryViewIds['personal'];
  inboxThreadViewCounts: Record<string, number>;
}): InboxTriageCounts => {
  const getViewCount = (viewId: string | undefined) =>
    isDefined(viewId) ? (inboxThreadViewCounts[viewId] ?? 0) : 0;

  return {
    openCount: getViewCount(personalViewIds.open),
    needsInputCount: getViewCount(personalViewIds.needsInput),
    mentionedCount: getViewCount(personalViewIds.mentions),
    assignedToMeCount: getViewCount(personalViewIds.assignedToMe),
    assignedCount: 0,
    unassignedCount: 0,
  };
};
