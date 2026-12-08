import { isDefined } from 'twenty-shared/utils';

import { type InboxSummaryViewIds } from '@/inbox/types/InboxSummaryViewIds';

export const computeInboxCountedViewIds = ({
  inboxSummaryViewIds,
  selectedChannelId,
}: {
  inboxSummaryViewIds: InboxSummaryViewIds;
  selectedChannelId: string | undefined;
}): string[] => {
  const { personal, byChannelId } = inboxSummaryViewIds;
  const selectedChannelViewIds = isDefined(selectedChannelId)
    ? byChannelId[selectedChannelId]
    : undefined;

  return [
    personal.open,
    personal.needsInput,
    personal.mentions,
    personal.assignedToMe,
    selectedChannelViewIds?.open,
    selectedChannelViewIds?.mentions,
    selectedChannelViewIds?.snoozed,
    selectedChannelViewIds?.done,
  ].filter(isDefined);
};
