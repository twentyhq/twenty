import { type InboxThreadChannelStatus } from '@/ai/types/InboxThreadChannelStatus';
import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { isDefined } from '@/utils/validation/isDefined';

export const getInboxThreadChannelStatus = ({
  lastActivityAt,
  channelArchivedAt,
  channelSnoozedUntil,
}: Partial<
  Pick<
    InboxThreadFacts,
    'lastActivityAt' | 'channelArchivedAt' | 'channelSnoozedUntil'
  >
>): InboxThreadChannelStatus => {
  if (
    !isDefined(channelArchivedAt) ||
    (isDefined(lastActivityAt) &&
      new Date(lastActivityAt) > new Date(channelArchivedAt))
  ) {
    return 'OPEN';
  }

  return isDefined(channelSnoozedUntil) ? 'SNOOZED' : 'DONE';
};
